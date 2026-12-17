-- HAP Killer Sudoku: world rankings (per-puzzle time attack + overall points). Run after 0001_init.sql.
--
-- Rules
-- * Only signed-in players appear. Guests can ask where a time *would* rank (rank_for).
-- * A solve with hints is recorded but never ranked and earns no points.
-- * Board time: best time for bank (L) and endless (S) puzzles; first attempt only for the daily (D).
-- * Points only for the first no-hint attempt: base[level] * (0.5 + 0.5 * min(1.5, par[level] / time)), daily x2.
--   Endless codes: at most 3 point-earning solves per day, and only once a second player agrees on the solution.
-- * Anti-cheat minimum: server start time, per-level time floor, solution hash (checked against known
--   bank/daily solutions; for endless codes the majority hash wins), 40 submissions per hour.

alter table public.profiles add column if not exists country_hidden boolean not null default false;

-- Solution hashes of every bank and daily puzzle (filled by 0003_known_solutions.sql).
create table if not exists public.known_solutions (
  hash text not null,
  ref text not null,             -- 'L3-17' for bank puzzles, 'daily-L4' for the daily pool of level 4
  primary key (ref, hash)
);
alter table public.known_solutions enable row level security;  -- no policies: functions only

create table if not exists public.runs (
  puzzle text not null,
  user_id uuid not null references auth.users on delete cascade,
  kind char(1) not null check (kind in ('L', 'D', 'S')),
  level smallint not null check (level between 1 and 5),
  started_at timestamptz,          -- current attempt; cleared on submit
  attempts integer not null default 0,
  first_ms integer,                -- first attempt, only when solved without hints
  best_ms integer,                 -- what the board shows
  best_at timestamptz,
  sol_hash text,
  flagged boolean not null default false,
  points real not null default 0,
  points_pending boolean not null default false,  -- endless: waiting for a second player to confirm
  points_day date,
  primary key (puzzle, user_id)
);
alter table public.runs enable row level security;
drop policy if exists "runs: read own" on public.runs;
create policy "runs: read own" on public.runs for select using (auth.uid() = user_id);
create index if not exists runs_board on public.runs (puzzle, best_ms) where best_ms is not null and not flagged;
create index if not exists runs_user on public.runs (user_id, kind, points_day);

create table if not exists public.player_stats (
  user_id uuid primary key references auth.users on delete cascade,
  points real not null default 0,
  solves integer not null default 0,
  week date not null default date_trunc('week', now())::date,
  week_points real not null default 0,
  rl_start timestamptz not null default now(),
  rl_count integer not null default 0
);
alter table public.player_stats enable row level security;
drop policy if exists "stats: read own" on public.player_stats;
create policy "stats: read own" on public.player_stats for select using (auth.uid() = user_id);
create index if not exists stats_all on public.player_stats (points desc) where points > 0;
create index if not exists stats_week on public.player_stats (week, week_points desc) where week_points > 0;

-- ---------------------------------------------------------------- helpers
create or replace function public._level_of(p text) returns smallint language sql immutable as $$
  select case
    when p ~ '^L[1-5]-[0-9]{1,3}$' then substr(p, 2, 1)::smallint
    when p ~ '^S-A[1-5][0-9A-Z]{9}$' then substr(p, 4, 1)::smallint
    when p ~ '^D-[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
      (array[5, 2, 2, 3, 3, 4, 4])[extract(dow from substr(p, 3)::date)::int + 1]::smallint
  end;
$$;

create or replace function public._award(uid uuid, pts real) returns void
language plpgsql security definer set search_path = public as $$
declare wk date := date_trunc('week', now())::date;
begin
  insert into player_stats(user_id, points, solves, week, week_points) values (uid, pts, 1, wk, pts)
  on conflict (user_id) do update set
    points = player_stats.points + pts,
    solves = player_stats.solves + 1,
    week_points = case when player_stats.week = wk then player_stats.week_points + pts else pts end,
    week = wk;
end $$;

-- ---------------------------------------------------------------- start / submit
create or replace function public.start_run(p text)
returns void language plpgsql security definer set search_path = public as $$
declare lvl smallint := _level_of(p);
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if lvl is null then raise exception 'bad puzzle'; end if;
  if p like 'D-%' and abs(substr(p, 3)::date - current_date) > 1 then raise exception 'bad day'; end if;
  insert into runs(puzzle, user_id, kind, level, started_at) values (p, auth.uid(), left(p, 1), lvl, now())
  on conflict (puzzle, user_id) do update set started_at = now();
end $$;

create or replace function public.submit_run(p text, ms integer, h smallint, m smallint, hash text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r runs;
  st player_stats;
  lvl smallint;
  bad boolean;
  first boolean;
  pts real := 0;
  confirmed boolean;
  floor_ms integer;
  par_ms integer;
  rnk record;
begin
  if uid is null then return jsonb_build_object('status', 'guest'); end if;
  select * into r from runs where puzzle = p and user_id = uid for update;
  if not found or r.started_at is null then return jsonb_build_object('status', 'nostart'); end if;

  -- rate limit: 40 submissions an hour
  insert into player_stats(user_id) values (uid) on conflict do nothing;
  select * into st from player_stats where user_id = uid for update;
  if now() - st.rl_start > interval '1 hour' then
    update player_stats set rl_start = now(), rl_count = 1 where user_id = uid;
  elsif st.rl_count >= 40 then
    return jsonb_build_object('status', 'limited');
  else
    update player_stats set rl_count = rl_count + 1 where user_id = uid;
  end if;

  lvl := r.level;
  floor_ms := (array[45000, 60000, 90000, 120000, 150000])[lvl];
  par_ms := (array[240000, 420000, 720000, 1080000, 1500000])[lvl];
  bad := ms is null or ms < floor_ms
      or ms > extract(epoch from (now() - r.started_at)) * 1000 + 5000
      or hash !~ '^[0-9a-f]{64}$'
      or (r.kind = 'L' and not exists (select 1 from known_solutions k where k.ref = p and k.hash = submit_run.hash))
      or (r.kind = 'D' and not exists (select 1 from known_solutions k where k.ref = 'daily-L' || lvl and k.hash = submit_run.hash));
  first := r.attempts = 0;

  update runs set attempts = attempts + 1, started_at = null, sol_hash = submit_run.hash where puzzle = p and user_id = uid;
  if bad then
    update runs set flagged = true where puzzle = p and user_id = uid;
    return jsonb_build_object('status', 'flagged');
  end if;
  if h > 0 then return jsonb_build_object('status', 'hints'); end if;

  if first then update runs set first_ms = ms where puzzle = p and user_id = uid; end if;
  if (r.kind = 'D' and first) or (r.kind <> 'D' and (r.best_ms is null or ms < r.best_ms)) then
    update runs set best_ms = ms, best_at = now() where puzzle = p and user_id = uid;
  end if;

  if first then
    pts := round(((array[10, 20, 35, 55, 80])[lvl] * (0.5 + 0.5 * least(1.5, par_ms::real / ms)) * (case when r.kind = 'D' then 2 else 1 end))::numeric, 1);
    if r.kind = 'S' then
      if (select count(*) from runs where user_id = uid and kind = 'S' and points > 0 and points_day = current_date) >= 3 then
        pts := 0;
      else
        confirmed := exists (select 1 from runs o where o.puzzle = p and o.user_id <> uid and o.sol_hash = submit_run.hash and o.best_ms is not null and not o.flagged);
        update runs set points = pts, points_day = current_date, points_pending = not confirmed where puzzle = p and user_id = uid;
        if confirmed then
          perform _award(uid, pts);
          -- the first player who solved this code gets their points now too
          perform _award(o.user_id, o.points) from runs o
            where o.puzzle = p and o.user_id <> uid and o.points_pending and o.sol_hash = submit_run.hash and not o.flagged;
          update runs set points_pending = false where puzzle = p and points_pending and sol_hash = submit_run.hash;
        end if;
      end if;
    else
      update runs set points = pts, points_day = current_date where puzzle = p and user_id = uid;
      perform _award(uid, pts);
    end if;
  end if;

  if not exists (select 1 from _eligible(p) e where e.user_id = uid) then
    return jsonb_build_object('status', 'unconfirmed');  -- endless code: another solution hash has the majority
  end if;
  select * into rnk from rank_for(p, (select best_ms from runs where puzzle = p and user_id = uid), uid);
  return jsonb_build_object('status', 'ok', 'rank', rnk.rank, 'total', rnk.total, 'first', first,
    'best', (select best_ms from runs where puzzle = p and user_id = uid), 'improved', r.best_ms is null or ms < r.best_ms,
    'points', pts, 'pending', coalesce(r.kind = 'S' and pts > 0 and not confirmed, false));
end $$;

-- ---------------------------------------------------------------- boards
-- Rows that count for a puzzle: unflagged, best time set, and for endless codes the majority solution.
create or replace function public._eligible(p text)
returns table(user_id uuid, best_ms integer, first_ms integer, best_at timestamptz)
language sql security definer set search_path = public stable as $$
  with e as (select * from runs where puzzle = p and best_ms is not null and not flagged),
  maj as (select sol_hash from e group by sol_hash order by count(*) desc, min(best_at) limit 1)
  select e.user_id, e.best_ms, e.first_ms, e.best_at from e
  where left(p, 1) <> 'S' or e.sol_hash = (select sol_hash from maj);
$$;

-- Where a time ranks (or would rank) on a puzzle's board.
create or replace function public.rank_for(p text, ms integer, me uuid default null)
returns table(rank bigint, total bigint)
language sql security definer set search_path = public stable as $$
  select 1 + count(*) filter (where e.best_ms < ms and e.user_id is distinct from me),
         count(*) + case when bool_or(e.user_id = me) then 0 else 1 end
  from _eligible(p) e;
$$;

create or replace function public.puzzle_board(p text, lim integer default 50)
returns table(rank bigint, nickname text, country text, time_ms integer, first_try boolean, is_me boolean, total bigint)
language sql security definer set search_path = public stable as $$
  with ranked as (
    select rank() over (order by e.best_ms, e.best_at) as rank,
           coalesce(pr.nickname, 'Player ' || upper(left(e.user_id::text, 4))) as nickname,
           case when pr.country_hidden then null else pr.country end as country,
           e.best_ms as time_ms, coalesce(e.first_ms = e.best_ms, false) as first_try,
           coalesce(e.user_id = auth.uid(), false) as is_me, count(*) over () as total
    from _eligible(p) e left join profiles pr on pr.id = e.user_id
  )
  select * from ranked where rank <= least(lim, 100) or is_me order by rank;
$$;

create or replace function public.global_board(period text default 'week', lim integer default 50)
returns table(rank bigint, nickname text, country text, points integer, solves integer, is_me boolean, total bigint)
language sql security definer set search_path = public stable as $$
  with s as (
    select st.user_id, case when period = 'week' then st.week_points else st.points end as pts, st.solves
    from player_stats st
    where (period = 'week' and st.week = date_trunc('week', now())::date and st.week_points > 0)
       or (period <> 'week' and st.points > 0)
  ),
  ranked as (
    select rank() over (order by s.pts desc) as rank,
           coalesce(pr.nickname, 'Player ' || upper(left(s.user_id::text, 4))) as nickname,
           case when pr.country_hidden then null else pr.country end as country,
           round(s.pts)::integer as points, s.solves, coalesce(s.user_id = auth.uid(), false) as is_me, count(*) over () as total
    from s left join profiles pr on pr.id = s.user_id
  )
  select * from ranked where rank <= least(lim, 100) or is_me order by rank;
$$;

-- ---------------------------------------------------------------- housekeeping
-- Endless codes nobody else played: drop after 30 days. Schedule daily if you enable pg_cron
-- (Database → Extensions → pg_cron), then run:
--   select cron.schedule('hap-prune', '0 4 * * *', 'select public.prune_runs()');
create or replace function public.prune_runs()
returns void language sql security definer set search_path = public as $$
  delete from runs r where r.kind = 'S' and coalesce(r.best_at, now() - interval '31 days') < now() - interval '30 days'
    and not exists (select 1 from runs o where o.puzzle = r.puzzle and o.user_id <> r.user_id);
  update runs set started_at = null where started_at < now() - interval '7 days';
$$;

revoke all on function public._level_of, public._award, public._eligible, public.start_run, public.submit_run,
  public.rank_for, public.puzzle_board, public.global_board, public.prune_runs from public, anon;
grant execute on function public.start_run, public.submit_run to authenticated;
grant execute on function public.rank_for, public.puzzle_board, public.global_board to anon, authenticated;
