-- Visit statistics for the owner's /stats/ page. No cookies, no IP, no account link:
-- each browser keeps a random visitor id in localStorage.
-- Run after 0001-0003. Safe to run again.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  vid text not null,            -- random per-browser id
  kind text not null,           -- view | start | win
  path text,                    -- app, ko/, ko/guide/rule-of-45/ ...
  ref text,                     -- ?ref= value or referring site, '' when direct
  lang text,
  tz text,                      -- time zone, used as a rough region
  dev text,                     -- m (phone/tablet), d (computer), n (store app)
  info text                     -- puzzle kind and level for start/win, e.g. D3, L2, S4
);
create index if not exists events_at on public.events (at);
create index if not exists events_vid_at on public.events (vid, at);
alter table public.events enable row level security;   -- no policies: only the functions below touch it

create table if not exists public.stats_key (
  id smallint primary key default 1 check (id = 1),
  hash text not null,
  created_at timestamptz not null default now()
);
alter table public.stats_key enable row level security;

create or replace function public.track(v text, k text, p text default null, r text default null,
  l text default null, z text default null, d text default null, i text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if v is null or length(v) not between 8 and 40 or k not in ('view', 'start', 'win') then return; end if;
  if (select count(*) from events where vid = v and at > now() - interval '1 minute') >= 30 then return; end if;
  insert into events (vid, kind, path, ref, lang, tz, dev, info)
  values (v, k, left(p, 120), left(coalesce(r, ''), 80), left(l, 8), left(z, 40), left(d, 1), left(i, 12));
end $$;

-- First visit to /stats/ sets the password; later visits must match it.
-- To reset it: delete from public.stats_key;
create or replace function public.stats_claim(key text)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if key is null or length(key) < 8 then return false; end if;
  insert into stats_key (id, hash) values (1, extensions.crypt(key, extensions.gen_salt('bf', 10)))
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  return n = 1;
end $$;

create or replace function public.stats_dashboard(key text, zone text default 'Asia/Seoul', days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  h text;
  today date;
  since timestamptz;
  res jsonb;
begin
  select hash into h from stats_key where id = 1;
  if h is null then return jsonb_build_object('status', 'unclaimed'); end if;
  if key is null or extensions.crypt(key, h) <> h then return jsonb_build_object('status', 'denied'); end if;
  begin perform now() at time zone zone; exception when others then zone := 'UTC'; end;
  days := greatest(7, least(coalesce(days, 30), 90));
  today := (now() at time zone zone)::date;
  since := (today - (days - 1))::timestamp at time zone zone;

  with e as (
    select *, (at at time zone zone)::date as day from events where at >= since
  ),
  series as (
    select d::date as day from generate_series(today - (days - 1), today, interval '1 day') d
  ),
  per_day as (
    select s.day,
      (select count(distinct vid) from e where e.day = s.day) as visitors,
      (select count(*) from e where e.day = s.day and kind = 'view') as views,
      (select count(*) from e where e.day = s.day and kind = 'start') as starts,
      (select count(*) from e where e.day = s.day and kind = 'win') as wins,
      (select count(*) from profiles p where (p.created_at at time zone zone)::date = s.day) as signups
    from series s
  )
  select jsonb_build_object(
    'status', 'ok',
    'zone', zone,
    'today', today,
    'live', (select count(distinct vid) from events where at > now() - interval '5 minutes'),
    'visitors', jsonb_build_object(
      'today', (select count(distinct vid) from e where day = today),
      'yesterday', (select count(distinct vid) from e where day = today - 1),
      'week', (select count(distinct vid) from e where day > today - 7),
      'period', (select count(distinct vid) from e),
      'all', (select count(distinct vid) from events)),
    'views_today', (select count(*) from e where day = today and kind = 'view'),
    'starts', jsonb_build_object('today', (select count(*) from e where day = today and kind = 'start'),
                                 'week', (select count(*) from e where day > today - 7 and kind = 'start')),
    'wins', jsonb_build_object('today', (select count(*) from e where day = today and kind = 'win'),
                               'week', (select count(*) from e where day > today - 7 and kind = 'win')),
    'members', jsonb_build_object('all', (select count(*) from profiles),
                                  'today', (select count(*) from profiles where (created_at at time zone zone)::date = today)),
    'ranked', jsonb_build_object('players', (select count(distinct user_id) from runs where best_ms is not null),
                                 'week', (select count(*) from runs where best_at > now() - interval '7 days')),
    'daily', (select jsonb_agg(jsonb_build_object('day', day, 'visitors', visitors, 'views', views,
                'starts', starts, 'wins', wins, 'signups', signups) order by day) from per_day),
    'refs', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (
               select coalesce(nullif(ref, ''), '(direct)') as k, count(distinct vid) as n from e
               where kind = 'view' group by 1 order by 2 desc limit 10) x),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (
               select coalesce(path, '?') as k, count(*) as n from e where kind = 'view'
               group by 1 order by 2 desc limit 10) x),
    'langs', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (
               select coalesce(lang, '?') as k, count(distinct vid) as n from e group by 1 order by 2 desc limit 8) x),
    'zones', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (
               select coalesce(tz, '?') as k, count(distinct vid) as n from e group by 1 order by 2 desc limit 8) x),
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (
               select coalesce(dev, '?') as k, count(distinct vid) as n from e group by 1 order by 2 desc) x),
    'levels', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 's', s, 'w', w) order by k), '[]') from (
               select info as k, count(*) filter (where kind = 'start') as s, count(*) filter (where kind = 'win') as w
               from e where kind in ('start', 'win') and info is not null group by 1) x)
  ) into res;
  return res;
end $$;

-- Optional housekeeping: keep 400 days of raw events.
create or replace function public.prune_events() returns void language sql security definer set search_path = public as $$
  delete from events where at < now() - interval '400 days';
$$;

revoke all on function public.track(text, text, text, text, text, text, text, text) from public;
revoke all on function public.stats_claim(text) from public;
revoke all on function public.stats_dashboard(text, text, int) from public;
revoke all on function public.prune_events() from public;
grant execute on function public.track(text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.stats_claim(text) to anon, authenticated;
grant execute on function public.stats_dashboard(text, text, int) to anon, authenticated;
