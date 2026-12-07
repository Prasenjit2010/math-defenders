-- Math Defenders update (December 2026): keep visitor numbers forever, for free.
-- Safe to run more than once. Run it in the Supabase SQL Editor after update-2026-12-stats.sql.
--
-- Vercel's free plan only guarantees 30 days of Web Analytics history. Twice a day this database
-- fetches the game site's own /api/visits?snapshot=1 (totals only: visitors and page views per day,
-- plus the device and operating-system split) and keeps a copy, so the Impact page can show
-- all-time numbers. It only ever reads from the game's own site, so nobody can feed it numbers.
-- Uses two extensions that come with every Supabase project: pg_net (web requests) and pg_cron
-- (a scheduler).

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

create table if not exists public.md_visits_daily (
  day        date primary key,             -- UTC day, as Vercel reports it
  visitors   integer not null default 0,   -- Vercel counts a device once per day
  pageviews  integer not null default 0,
  devices    jsonb,                        -- [{name, visitors, pageviews}] for that whole day
  os         jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.md_visits_requests (
  id      bigint primary key,              -- pg_net request id, waiting to be read
  made_at timestamptz not null default now()
);
alter table public.md_visits_daily enable row level security;
alter table public.md_visits_requests enable row level security;
revoke all on public.md_visits_daily from anon, authenticated;
revoke all on public.md_visits_requests from anon, authenticated;

-- Step 1: ask the game site for the latest numbers. pg_net sends the request after this finishes.
create or replace function public.md_visits_pull()
returns bigint language plpgsql security definer set search_path = public, extensions as $$
declare v_id bigint;
begin
  v_id := net.http_get(url := 'https://mathdefenders.vercel.app/api/visits?snapshot=1', timeout_milliseconds := 20000);
  insert into public.md_visits_requests (id) values (v_id) on conflict do nothing;
  delete from public.md_visits_requests where made_at < now() - interval '1 day';
  return v_id;
end $$;

-- Step 2 (ten minutes later): read the answers and save them. A day's numbers only ever go up,
-- so a later, shorter Vercel window can never shrink what was already saved.
create or replace function public.md_visits_store()
returns integer language plpgsql security definer set search_path = public as $$
declare
  r record; j jsonb; d jsonb; n integer := 0; v_day date;
begin
  for r in
    select h.id, h.content from net._http_response h
    join public.md_visits_requests q on q.id = h.id
    where h.status_code = 200 order by h.id
  loop
    begin j := r.content::jsonb; exception when others then j := null; end;
    if j is not null and coalesce((j->>'available')::boolean, false) then
      for d in select * from jsonb_array_elements(coalesce(j->'daily', '[]'::jsonb)) loop
        if coalesce(d->>'day', '') ~ '^\d{4}-\d{2}-\d{2}$' then
          v_day := (d->>'day')::date;
          if v_day between date '2026-01-01' and (now() at time zone 'UTC')::date then
            insert into public.md_visits_daily as m (day, visitors, pageviews)
            values (v_day, greatest(0, coalesce((d->>'visitors')::int, 0)), greatest(0, coalesce((d->>'pageviews')::int, 0)))
            on conflict (day) do update set
              visitors = greatest(m.visitors, excluded.visitors),
              pageviews = greatest(m.pageviews, excluded.pageviews),
              updated_at = now();
            n := n + 1;
          end if;
        end if;
      end loop;
      if coalesce(j#>>'{yesterday,day}', '') ~ '^\d{4}-\d{2}-\d{2}$'
         and jsonb_typeof(j#>'{yesterday,devices}') = 'array' and jsonb_typeof(j#>'{yesterday,os}') = 'array' then
        insert into public.md_visits_daily as m (day, devices, os)
        values ((j#>>'{yesterday,day}')::date, j#>'{yesterday,devices}', j#>'{yesterday,os}')
        on conflict (day) do update set devices = excluded.devices, os = excluded.os, updated_at = now();
      end if;
    end if;
    delete from public.md_visits_requests where id = r.id;
  end loop;
  return n;
end $$;

revoke all on function public.md_visits_pull() from public, anon, authenticated;
revoke all on function public.md_visits_store() from public, anon, authenticated;

-- Twice a day (UTC): fetch at :10, save at :20. 06:10 UTC is just after midnight in Arkansas.
select cron.schedule('md-visits-pull',  '10 6,18 * * *', 'select public.md_visits_pull()');
select cron.schedule('md-visits-store', '20 6,18 * * *', 'select public.md_visits_store()');

-- Public totals: the game counters plus the saved visitor history.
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
    'visits', json_build_object(
      'daily', coalesce((select json_agg(json_build_object('day', day, 'visitors', visitors, 'pageviews', pageviews) order by day)
                         from public.md_visits_daily where day > (now() at time zone 'UTC')::date - 400), '[]'::json),
      'breakdown_since', (select min(day) from public.md_visits_daily where jsonb_array_length(coalesce(devices, '[]'::jsonb)) > 0),
      'breakdown_through', (select max(day) from public.md_visits_daily where jsonb_array_length(coalesce(devices, '[]'::jsonb)) > 0),
      'devices', coalesce((select json_agg(json_build_object('name', name, 'visitors', v, 'pageviews', p) order by v desc)
                           from (select e->>'name' as name, sum(coalesce((e->>'visitors')::int, 0)) v, sum(coalesce((e->>'pageviews')::int, 0)) p
                                 from public.md_visits_daily, jsonb_array_elements(coalesce(devices, '[]'::jsonb)) e group by 1) x), '[]'::json),
      'os', coalesce((select json_agg(json_build_object('name', name, 'visitors', v, 'pageviews', p) order by v desc)
                      from (select e->>'name' as name, sum(coalesce((e->>'visitors')::int, 0)) v, sum(coalesce((e->>'pageviews')::int, 0)) p
                            from public.md_visits_daily, jsonb_array_elements(coalesce(os, '[]'::jsonb)) e group by 1) x), '[]'::json)),
    'as_of', now())
  from t, c;
$$;
grant execute on function public.md_public_stats() to anon, authenticated;
