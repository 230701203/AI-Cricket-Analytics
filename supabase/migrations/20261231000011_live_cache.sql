-- One row holding the last answer from CricketData.org, so that page views do not
-- use up the daily limit. Only the `live` Edge Function (service role) touches it.
create table public.live_cache (
  id int primary key default 1 check (id = 1),
  matches jsonb not null default '[]',
  fetched_at timestamptz,
  attempted_at timestamptz not null default 'epoch',
  error text
);
alter table public.live_cache enable row level security;
revoke all on public.live_cache from anon, authenticated;
grant all on public.live_cache to service_role;
insert into public.live_cache default values;
