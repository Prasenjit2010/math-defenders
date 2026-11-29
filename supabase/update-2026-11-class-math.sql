-- Math Defenders update (November 2026): the math a teacher picks for the whole class.
-- Safe to run more than once. Run it in the Supabase SQL Editor after schema.sql.
-- A topic looks like 'u:g5:1-2' (grade 5, modules 1-2) or 'cat:g5fracadd' (one topic).

alter table public.md_classes add column if not exists topic text;
alter table public.md_classes drop constraint if exists md_classes_topic_check;
alter table public.md_classes add constraint md_classes_topic_check
  check (topic is null or topic ~ '^(u|cat|band):[a-z0-9:-]{2,24}$');

-- Anyone with the class code can see which math the class plays (nothing else).
create or replace function public.md_class_topic(p_code text)
returns text language sql stable security definer set search_path = public as $$
  select topic from public.md_classes where code = upper(trim(coalesce(p_code, '')));
$$;

-- Teacher saves the class math (needs the class PIN).
create or replace function public.md_set_topic(p_code text, p_pin text, p_topic text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_topic is not null and p_topic !~ '^(u|cat|band):[a-z0-9:-]{2,24}$' then
    raise exception 'That math choice is not valid.';
  end if;
  if not public.md_pin_ok(p_code, p_pin) then return false; end if;
  update public.md_classes set topic = p_topic where code = upper(trim(p_code));
  return found;
end $$;

-- Joining now also returns the class math, so the student plays what the teacher picked.
create or replace function public.md_join(p_code text, p_nickname text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_nick text := regexp_replace(trim(coalesce(p_nickname, '')), '\s+', ' ', 'g');
  v_topic text;
  p      public.md_players;
begin
  select topic into v_topic from public.md_classes where code = v_code;
  if not found then return null; end if;
  if char_length(v_nick) < 1 or char_length(v_nick) > 18 then raise exception 'Nickname must be 1 to 18 characters'; end if;
  select * into p from public.md_players where class_code = v_code and nickname_key = lower(v_nick);
  if not found then
    if (select count(*) from public.md_players where class_code = v_code) >= 200 then
      raise exception 'This class is full (200 students).';
    end if;
    insert into public.md_players (class_code, nickname, nickname_key)
    values (v_code, v_nick, lower(v_nick))
    on conflict (class_code, nickname_key) do nothing;
    select * into p from public.md_players where class_code = v_code and nickname_key = lower(v_nick);
  end if;
  return json_build_object('id', p.id, 'nickname', p.nickname, 'elo', p.elo, 'best_wave', p.best_wave,
    'answered', p.answered, 'correct', p.correct, 'best_streak', p.best_streak, 'games', p.games,
    'returning', p.games > 0 or p.answered > 0, 'topic', v_topic);
end $$;

grant execute on function public.md_class_topic(text) to anon, authenticated;
grant execute on function public.md_set_topic(text, text, text) to anon, authenticated;
grant execute on function public.md_join(text, text) to anon, authenticated;
