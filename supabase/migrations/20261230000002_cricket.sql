-- Cricket data. Reference tables are written only by server jobs (service_role).
-- A match or tournament with no owner (created_by is null) is official imported data.

create type public.player_role as enum ('batter', 'bowler', 'all-rounder', 'wicketkeeper');
create type public.stat_span as enum ('last_3y', 'career');
create type public.match_status as enum ('scheduled', 'live', 'completed', 'abandoned');
create type public.tournament_status as enum ('upcoming', 'ongoing', 'completed');
create type public.cricket_format as enum ('t20', 'odi', 'test');
create type public.data_source as enum ('manual', 'cricsheet', 'cricapi');

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  short_name text not null,
  country text not null,
  accent text not null default '#22c55e',
  flag text not null default '',
  -- The five teams this app follows. Their opponents are stored with false.
  is_tracked boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams on delete cascade,
  full_name text not null,
  country text not null,
  role public.player_role,
  batting_style text,
  bowling_style text,
  dob date,
  is_captain boolean not null default false,
  cricsheet_id text unique,
  cricapi_id text unique,
  created_at timestamptz not null default now()
);
create index players_team_idx on public.players (team_id);

-- Filled from imported matches in stage 3. No hand-typed figures.
create table public.player_stats (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players on delete cascade,
  span public.stat_span not null default 'last_3y',
  format public.cricket_format not null default 't20',
  matches int not null default 0, innings int not null default 0, runs int not null default 0,
  balls_faced int not null default 0, high_score int not null default 0,
  batting_avg numeric(6,2), strike_rate numeric(6,2),
  fifties int not null default 0, hundreds int not null default 0, wickets int not null default 0,
  balls_bowled int not null default 0, runs_conceded int not null default 0,
  economy numeric(6,2), bowling_avg numeric(6,2),
  best_bowling text not null default '-', catches int not null default 0,
  unique (player_id, span, format)
);

create table public.player_phase_stats (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players on delete cascade,
  format public.cricket_format not null default 't20',
  phase text not null,
  vs_type text not null,
  runs int not null default 0, balls int not null default 0,
  strike_rate numeric(6,2), dismissals int not null default 0,
  unique (player_id, format, phase, vs_type)
);

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  city text,
  country text,
  avg_first_innings int,
  pace_factor numeric(4,2),
  spin_factor numeric(4,2),
  notes text not null default ''
);

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  created_by uuid default auth.uid() references auth.users on delete cascade,
  name text not null,
  format text not null default 'T20',
  start_date date,
  end_date date,
  status public.tournament_status not null default 'upcoming',
  created_at timestamptz not null default now()
);

create table public.tournament_teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments on delete cascade,
  team_id uuid not null references public.teams on delete cascade,
  played int not null default 0, won int not null default 0, lost int not null default 0,
  points int not null default 0, nrr numeric(6,3) not null default 0,
  unique (tournament_id, team_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  created_by uuid default auth.uid() references auth.users on delete cascade,
  tournament_id uuid references public.tournaments on delete set null,
  home_team_id uuid not null references public.teams,
  away_team_id uuid not null references public.teams,
  venue_id uuid references public.venues,
  format public.cricket_format not null default 't20',
  source public.data_source not null default 'manual',
  external_id text,
  last_synced_at timestamptz,
  scheduled_at timestamptz not null default now(),
  status public.match_status not null default 'scheduled',
  overs int default 20,
  toss_winner_id uuid references public.teams,
  toss_decision text check (toss_decision in ('bat', 'bowl')),
  winner_team_id uuid references public.teams,
  result_text text,
  created_at timestamptz not null default now(),
  check (home_team_id <> away_team_id),
  unique (source, external_id)
);
create index matches_date_idx on public.matches (scheduled_at);

create table public.match_squads (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches on delete cascade,
  team_id uuid not null references public.teams on delete cascade,
  player_id uuid not null references public.players on delete cascade,
  in_playing_xi boolean not null default false,
  is_captain boolean not null default false,
  is_wicketkeeper boolean not null default false,
  batting_order int not null default 0,
  unique (match_id, player_id)
);

create table public.innings (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches on delete cascade,
  number int not null check (number between 1 and 4),
  batting_team_id uuid not null references public.teams,
  bowling_team_id uuid not null references public.teams,
  runs int not null default 0, wickets int not null default 0 check (wickets between 0 and 10),
  balls int not null default 0, extras int not null default 0,
  is_complete boolean not null default false,
  unique (match_id, number)
);

create table public.balls (
  id uuid primary key default gen_random_uuid(),
  innings_id uuid not null references public.innings on delete cascade,
  over_number int not null check (over_number >= 0),
  ball_number int not null check (ball_number >= 1),
  batter_id uuid references public.players,
  non_striker_id uuid references public.players,
  bowler_id uuid references public.players,
  fielder_id uuid references public.players,
  runs_off_bat int not null default 0 check (runs_off_bat >= 0),
  extra_runs int not null default 0 check (extra_runs >= 0),
  extra_type text check (extra_type in ('wide', 'no-ball', 'bye', 'leg-bye', 'penalty')),
  is_wicket boolean not null default false,
  wicket_type text,
  dismissed_player_id uuid references public.players,
  commentary text,
  created_at timestamptz not null default now()
);
create index balls_innings_idx on public.balls (innings_id, over_number, ball_number);

create table public.player_match_stats (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches on delete cascade,
  player_id uuid not null references public.players on delete cascade,
  runs int not null default 0, balls_faced int not null default 0,
  fours int not null default 0, sixes int not null default 0, was_out boolean not null default false,
  balls_bowled int not null default 0, runs_conceded int not null default 0,
  wickets int not null default 0, catches int not null default 0,
  unique (match_id, player_id)
);
create index player_match_stats_player_idx on public.player_match_stats (player_id);

create table public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  source public.data_source not null,
  status text not null,
  detail text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

-- Security
alter table public.teams enable row level security;
revoke all on public.teams from anon, authenticated;
grant all on public.teams to service_role;
alter table public.players enable row level security;
revoke all on public.players from anon, authenticated;
grant all on public.players to service_role;
alter table public.player_stats enable row level security;
revoke all on public.player_stats from anon, authenticated;
grant all on public.player_stats to service_role;
alter table public.player_phase_stats enable row level security;
revoke all on public.player_phase_stats from anon, authenticated;
grant all on public.player_phase_stats to service_role;
alter table public.venues enable row level security;
revoke all on public.venues from anon, authenticated;
grant all on public.venues to service_role;
alter table public.player_match_stats enable row level security;
revoke all on public.player_match_stats from anon, authenticated;
grant all on public.player_match_stats to service_role;
grant select on public.teams to authenticated;
create policy "signed-in read" on public.teams for select to authenticated using (true);
grant select on public.players to authenticated;
create policy "signed-in read" on public.players for select to authenticated using (true);
grant select on public.player_stats to authenticated;
create policy "signed-in read" on public.player_stats for select to authenticated using (true);
grant select on public.player_phase_stats to authenticated;
create policy "signed-in read" on public.player_phase_stats for select to authenticated using (true);
grant select on public.venues to authenticated;
create policy "signed-in read" on public.venues for select to authenticated using (true);
grant select on public.player_match_stats to authenticated;
create policy "signed-in read" on public.player_match_stats for select to authenticated using (true);
alter table public.sync_logs enable row level security;
revoke all on public.sync_logs from anon, authenticated;
grant all on public.sync_logs to service_role;
alter table public.tournaments enable row level security;
revoke all on public.tournaments from anon, authenticated;
grant all on public.tournaments to service_role;
alter table public.tournament_teams enable row level security;
revoke all on public.tournament_teams from anon, authenticated;
grant all on public.tournament_teams to service_role;
alter table public.matches enable row level security;
revoke all on public.matches from anon, authenticated;
grant all on public.matches to service_role;
alter table public.match_squads enable row level security;
revoke all on public.match_squads from anon, authenticated;
grant all on public.match_squads to service_role;
alter table public.innings enable row level security;
revoke all on public.innings from anon, authenticated;
grant all on public.innings to service_role;
alter table public.balls enable row level security;
revoke all on public.balls from anon, authenticated;
grant all on public.balls to service_role;
grant select, insert, update, delete on public.tournaments to authenticated;
grant select, insert, update, delete on public.tournament_teams to authenticated;
grant select, insert, update, delete on public.matches to authenticated;
grant select, insert, update, delete on public.match_squads to authenticated;
grant select, insert, update, delete on public.innings to authenticated;
grant select, insert, update, delete on public.balls to authenticated;

create policy "read" on public.tournaments for select to authenticated
  using (created_by is null or created_by = auth.uid() or public.manages(created_by));
create policy "insert" on public.tournaments for insert to authenticated
  with check (created_by = auth.uid());
create policy "update" on public.tournaments for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "delete" on public.tournaments for delete to authenticated
  using (created_by = auth.uid());

create policy "read" on public.tournament_teams for select to authenticated
  using (exists (select 1 from public.tournaments p where p.id = tournament_id));
create policy "insert" on public.tournament_teams for insert to authenticated
  with check (exists (select 1 from public.tournaments p where p.id = tournament_id and p.created_by = auth.uid()));
create policy "update" on public.tournament_teams for update to authenticated
  using (exists (select 1 from public.tournaments p where p.id = tournament_id and p.created_by = auth.uid())) with check (exists (select 1 from public.tournaments p where p.id = tournament_id and p.created_by = auth.uid()));
create policy "delete" on public.tournament_teams for delete to authenticated
  using (exists (select 1 from public.tournaments p where p.id = tournament_id and p.created_by = auth.uid()));

create policy "read" on public.matches for select to authenticated
  using (created_by is null or created_by = auth.uid() or public.manages(created_by));
create policy "insert" on public.matches for insert to authenticated
  with check (created_by = auth.uid() and source = 'manual'
    and (tournament_id is null or exists (select 1 from public.tournaments p where p.id = matches.tournament_id and p.created_by = auth.uid())));
create policy "update" on public.matches for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid() and source = 'manual'
    and (tournament_id is null or exists (select 1 from public.tournaments p where p.id = matches.tournament_id and p.created_by = auth.uid())));
create policy "delete" on public.matches for delete to authenticated
  using (created_by = auth.uid());

create policy "read" on public.match_squads for select to authenticated
  using (exists (select 1 from public.matches p where p.id = match_id));
create policy "insert" on public.match_squads for insert to authenticated
  with check (exists (select 1 from public.matches p where p.id = match_id and p.created_by = auth.uid()));
create policy "update" on public.match_squads for update to authenticated
  using (exists (select 1 from public.matches p where p.id = match_id and p.created_by = auth.uid())) with check (exists (select 1 from public.matches p where p.id = match_id and p.created_by = auth.uid()));
create policy "delete" on public.match_squads for delete to authenticated
  using (exists (select 1 from public.matches p where p.id = match_id and p.created_by = auth.uid()));

create policy "read" on public.innings for select to authenticated
  using (exists (select 1 from public.matches p where p.id = match_id));
create policy "insert" on public.innings for insert to authenticated
  with check (exists (select 1 from public.matches p where p.id = match_id and p.created_by = auth.uid()));
create policy "update" on public.innings for update to authenticated
  using (exists (select 1 from public.matches p where p.id = match_id and p.created_by = auth.uid())) with check (exists (select 1 from public.matches p where p.id = match_id and p.created_by = auth.uid()));
create policy "delete" on public.innings for delete to authenticated
  using (exists (select 1 from public.matches p where p.id = match_id and p.created_by = auth.uid()));

create policy "read" on public.balls for select to authenticated
  using (exists (select 1 from public.innings p where p.id = innings_id));
create policy "insert" on public.balls for insert to authenticated
  with check (exists (select 1 from public.innings i join public.matches p on p.id = i.match_id where i.id = innings_id and p.created_by = auth.uid()));
create policy "update" on public.balls for update to authenticated
  using (exists (select 1 from public.innings i join public.matches p on p.id = i.match_id where i.id = innings_id and p.created_by = auth.uid())) with check (exists (select 1 from public.innings i join public.matches p on p.id = i.match_id where i.id = innings_id and p.created_by = auth.uid()));
create policy "delete" on public.balls for delete to authenticated
  using (exists (select 1 from public.innings i join public.matches p on p.id = i.match_id where i.id = innings_id and p.created_by = auth.uid()));

alter publication supabase_realtime add table public.balls, public.innings, public.matches;
