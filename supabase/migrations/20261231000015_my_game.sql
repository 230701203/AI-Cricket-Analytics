-- "My game": everyday players' and teams' own details, matches and coaching questions.
-- Open to guests too, and always private to the owner.

create table public.game_profiles (
  created_by uuid primary key default auth.uid() references auth.users on delete cascade,
  kind text not null default 'player' check (kind in ('player', 'team')),
  name text not null check (length(name) between 1 and 80),
  age int check (age between 5 and 90),
  height_cm int check (height_cm between 80 and 230),
  weight_kg int check (weight_kg between 15 and 200),
  squad_size int check (squad_size between 2 and 40),
  role text not null default '' check (length(role) <= 40),
  batting_style text not null default '' check (length(batting_style) <= 40),
  bowling_style text not null default '' check (length(bowling_style) <= 40),
  level text not null default '' check (length(level) <= 40),
  goals text not null default '' check (length(goals) <= 500),
  updated_at timestamptz not null default now()
);

create table public.game_matches (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  played_on date not null,
  opponent text not null default '' check (length(opponent) <= 80),
  result text not null default '' check (result in ('', 'won', 'lost', 'tied', 'no result')),
  -- A player's own figures, or the team's totals.
  runs int check (runs between 0 and 2000),
  balls_faced int check (balls_faced between 0 and 3000),
  was_out boolean not null default false,
  balls_bowled int check (balls_bowled between 0 and 3000),
  runs_conceded int check (runs_conceded between 0 and 2000),
  wickets int check (wickets between 0 and 20),
  catches int check (catches between 0 and 20),
  notes text not null default '' check (length(notes) <= 300),
  created_at timestamptz not null default now()
);
create index game_matches_owner_idx on public.game_matches (created_by, played_on desc);

create table public.game_questions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  question text not null check (length(question) between 1 and 500),
  answer text not null check (length(answer) <= 4000),
  created_at timestamptz not null default now()
);
create index game_questions_owner_idx on public.game_questions (created_by, created_at);

do $$
declare t text;
begin
  foreach t in array array['game_profiles', 'game_matches', 'game_questions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create policy "owner only" on public.%I to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid())', t);
  end loop;
end $$;

-- Guest AI questions are counted here. Only the function below writes to it.
create table public.guest_ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null default current_date,
  used int not null default 0,
  primary key (user_id, day)
);
alter table public.guest_ai_usage enable row level security;
revoke all on public.guest_ai_usage from anon, authenticated;
grant all on public.guest_ai_usage to service_role;

-- Takes one question from the caller's allowance: 10 a day each, 200 a day for all guests.
create function public.use_guest_ai() returns boolean
language plpgsql security definer set search_path = '' as $$
declare mine int;
begin
  if auth.uid() is null then return false; end if;
  if (select coalesce(sum(used), 0) from public.guest_ai_usage where day = current_date) >= 200 then
    return false;
  end if;
  insert into public.guest_ai_usage as u (user_id, used) values (auth.uid(), 1)
  on conflict (user_id, day) do update set used = u.used + 1 where u.used < 10
  returning used into mine;
  return mine is not null;
end $$;
revoke all on function public.use_guest_ai() from public, anon;
grant execute on function public.use_guest_ai() to authenticated;
