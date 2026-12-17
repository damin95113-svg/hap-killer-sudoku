-- HAP Killer Sudoku: accounts, sync and daily leaderboard (Supabase free tier).
-- Run once in the Supabase SQL editor.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text unique check (char_length(nickname) between 2 and 20),
  country text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles for select using (auth.uid() = id);
create policy "profiles: insert own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: update own" on public.profiles for update using (auth.uid() = id);

-- Whole local state (records, favorites) as one JSON blob, merged on the device.
create table if not exists public.user_state (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;
create policy "state: read own" on public.user_state for select using (auth.uid() = user_id);
create policy "state: insert own" on public.user_state for insert with check (auth.uid() = user_id);
create policy "state: update own" on public.user_state for update using (auth.uid() = user_id);

-- Daily runs are written only through the functions below (anti-cheat minimum).
create table if not exists public.daily_runs (
  day date not null,
  user_id uuid not null references auth.users on delete cascade,
  level smallint not null,
  started_at timestamptz not null default now(),
  time_ms integer,
  hints smallint,
  mistakes smallint,
  submitted_at timestamptz,
  flagged boolean not null default false,
  primary key (day, user_id)
);
alter table public.daily_runs enable row level security;
create policy "runs: read own" on public.daily_runs for select using (auth.uid() = user_id);

create or replace function public.start_daily(d date, lvl smallint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if d < current_date - 1 or d > current_date + 1 then raise exception 'bad day'; end if;
  insert into daily_runs(day, user_id, level) values (d, auth.uid(), lvl) on conflict do nothing;
end $$;

create or replace function public.submit_daily(d date, ms integer, h smallint, m smallint)
returns void language plpgsql security definer set search_path = public as $$
declare r daily_runs; floor_ms integer;
begin
  select * into r from daily_runs where day = d and user_id = auth.uid();
  if not found or r.submitted_at is not null then return; end if;  -- first submission only
  floor_ms := (array[45000, 60000, 90000, 120000, 150000])[greatest(1, least(5, r.level))];
  update daily_runs set time_ms = ms, hints = h, mistakes = m, submitted_at = now(),
    flagged = ms < floor_ms or ms > extract(epoch from (now() - r.started_at)) * 1000 + 60000
  where day = d and user_id = auth.uid();
end $$;

create or replace function public.daily_leaderboard(d date, lim integer default 50)
returns table(rank bigint, nickname text, time_ms integer, is_me boolean)
language sql security definer set search_path = public stable as $$
  with ranked as (
    select rank() over (order by r.time_ms) as rank, coalesce(p.nickname, 'Player') as nickname, r.time_ms,
           r.user_id = auth.uid() as is_me
    from daily_runs r left join profiles p on p.id = r.user_id
    where r.day = d and r.submitted_at is not null and r.hints = 0 and not r.flagged
  )
  select * from ranked where rank <= lim or is_me order by rank;
$$;

-- In-app account deletion (required by both app stores).
create or replace function public.delete_account()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.start_daily, public.submit_daily, public.daily_leaderboard, public.delete_account from public, anon;
grant execute on function public.start_daily, public.submit_daily, public.delete_account to authenticated;
grant execute on function public.daily_leaderboard to anon, authenticated;
