-- Math Defenders update (December 2026): anonymous play counters for the public Impact page.
-- Safe to run more than once. Run it in the Supabase SQL Editor after the earlier files.
--
-- What is stored: per day and per grade, how many games were played, problems answered,
-- answers correct and waves cleared. Nothing about who played: no nickname, class code,
-- IP address, device or browser details.
--
-- While a game is running, the game sends a random one-time ticket with its counts, so the
-- server can check that the counts are believable for how long the game has run. A ticket is
-- made fresh for every game, is never saved on the device, and is deleted after 2 days.

create table if not exists public.md_stats (
  day     date not null,
  grade   text not null check (grade in ('k1', 'g2', 'g3', 'g4', 'g5', 'g6')),
  games   integer not null default 0,
  answers bigint  not null default 0,
  correct bigint  not null default 0,
  waves   bigint  not null default 0,
  primary key (day, grade)
);

create table if not exists public.md_stat_games (
  ticket     uuid primary key,
  started_at timestamptz not null default now(),
  answers    integer not null default 0,
  correct    integer not null default 0,
  waves      integer not null default 0
);
create index if not exists md_stat_games_started_idx on public.md_stat_games (started_at);

alter table public.md_stats enable row level security;
alter table public.md_stat_games enable row level security;
revoke all on public.md_stats from anon, authenticated;
revoke all on public.md_stat_games from anon, authenticated;

-- The game reports counts here. Counts that are not believable are trimmed, never added:
--   * at most 60 answers, 20 waves per report; "correct" never exceeds "answered"
--   * a game can't count more than 90 problems or 10 waves a minute (plus a small head
--     start), measured from when its ticket first arrived
--   * a ticket stops counting after 8 hours; at most 300 new games a minute are counted
--     across the whole server
create or replace function public.md_track(p_ticket uuid, p_grade text, p_answers int, p_correct int, p_waves int)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_day  date := (now() at time zone 'America/Chicago')::date;
  v_new  boolean := false;
  v_rows int;
  g      public.md_stat_games;
  v_secs numeric;
  v_ans  int := least(greatest(coalesce(p_answers, 0), 0), 60);
  v_cor  int;
  v_wav  int := least(greatest(coalesce(p_waves, 0), 0), 20);
begin
  if p_ticket is null or p_grade is null or p_grade not in ('k1', 'g2', 'g3', 'g4', 'g5', 'g6') then return false; end if;
  v_cor := least(greatest(coalesce(p_correct, 0), 0), v_ans);

  select * into g from public.md_stat_games where ticket = p_ticket for update;
  if not found then
    if v_ans = 0 and v_wav = 0 then return false; end if;   -- a game counts once it has an answer or a wave
    if (select count(*) from public.md_stat_games where started_at > now() - interval '1 minute') >= 300 then return false; end if;
    insert into public.md_stat_games (ticket) values (p_ticket) on conflict (ticket) do nothing;
    get diagnostics v_rows = row_count;
    v_new := v_rows = 1;   -- only the report that created the ticket counts the game
    select * into g from public.md_stat_games where ticket = p_ticket for update;
    if random() < 0.02 then delete from public.md_stat_games where started_at < now() - interval '2 days'; end if;
  end if;
  if g.started_at < now() - interval '8 hours' then return false; end if;

  v_secs := extract(epoch from now() - g.started_at);
  v_ans := least(v_ans, greatest(0, floor(30 + 1.5 * v_secs)::int - g.answers));
  v_cor := least(v_cor, v_ans);
  v_wav := least(v_wav, greatest(0, floor(3 + v_secs / 6)::int - g.waves));
  if not v_new and v_ans = 0 and v_wav = 0 then return true; end if;

  update public.md_stat_games set answers = answers + v_ans, correct = correct + v_cor, waves = waves + v_wav where ticket = p_ticket;
  insert into public.md_stats as s (day, grade, games, answers, correct, waves)
  values (v_day, p_grade, case when v_new then 1 else 0 end, v_ans, v_cor, v_wav)
  on conflict (day, grade) do update set
    games = s.games + excluded.games, answers = s.answers + excluded.answers,
    correct = s.correct + excluded.correct, waves = s.waves + excluded.waves;
  return true;
end $$;

-- Public totals for the Impact page and the GitHub badge. Anyone can read these.
-- "classes" counts teacher classes made since counting began whose students have answered problems.
create or replace function public.md_public_stats()
returns json language sql stable security definer set search_path = public as $$
  with t as (
    select coalesce(sum(games), 0) as games, coalesce(sum(answers), 0) as answers,
           coalesce(sum(correct), 0) as correct, coalesce(sum(waves), 0) as waves,
           min(day) as since, count(distinct day) filter (where games > 0) as days
    from public.md_stats
  ), c as (
    select count(distinct p.class_code) as classes, count(*) as students
    from public.md_players p join public.md_classes k on k.code = p.class_code
    where k.created_at >= timestamptz '2026-12-03 00:00 America/Chicago' and p.answered > 0
  )
  select json_build_object(
    'games', t.games, 'answers', t.answers, 'correct', t.correct, 'waves', t.waves,
    'since', t.since, 'days_active', t.days,
    'classes', c.classes, 'class_students', c.students,
    'by_grade', coalesce((select json_object_agg(grade, json_build_object('games', g, 'answers', a, 'correct', k) order by grade)
                          from (select grade, sum(games) g, sum(answers) a, sum(correct) k from public.md_stats group by grade) x), '{}'::json),
    'daily', coalesce((select json_agg(json_build_object('day', day, 'games', g, 'answers', a) order by day)
                       from (select day, sum(games) g, sum(answers) a from public.md_stats
                             where day > (now() at time zone 'America/Chicago')::date - 120 group by day) y), '[]'::json),
    'as_of', now())
  from t, c;
$$;

grant execute on function public.md_track(uuid, text, int, int, int) to anon, authenticated;
grant execute on function public.md_public_stats() to anon, authenticated;
