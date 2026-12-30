-- Each user's own analysis, auction and assistant data.

create table public.pitch_reports (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  match_id uuid references public.matches on delete set null,
  venue_name text not null default '',
  grass_cover int not null default 50 check (grass_cover between 0 and 100),
  moisture int not null default 50 check (moisture between 0 and 100),
  hardness int not null default 50 check (hardness between 0 and 100),
  cracks int not null default 20 check (cracks between 0 and 100),
  bounce int not null default 50 check (bounce between 0 and 100),
  weather text not null default 'Clear',
  dew_expected boolean not null default false,
  ai_verdict jsonb,
  created_at timestamptz not null default now()
);

create table public.predictions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  match_id uuid references public.matches on delete cascade,
  kind text not null,
  inputs jsonb not null default '{}',
  output jsonb not null default '{}',
  factors jsonb not null default '[]',
  model_version text not null default 'v1',
  created_at timestamptz not null default now()
);

create table public.match_summaries (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  match_id uuid not null references public.matches on delete cascade,
  content text not null,
  model_version text not null,
  created_at timestamptz not null default now()
);

create table public.training_plans (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  player_id uuid not null references public.players on delete cascade,
  plan jsonb not null default '{}',
  progress int not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now()
);

create table public.auctions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  budget numeric(12,2) not null default 100 check (budget > 0),
  currency text not null default 'Cr',
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table public.auction_players (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions on delete cascade,
  player_id uuid not null references public.players on delete cascade,
  base_price numeric(10,2) not null default 1,
  predicted_value numeric(10,2),
  valuation_factors jsonb,
  sold_price numeric(10,2),
  is_bought boolean not null default false,
  unique (auction_id, player_id)
);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now()
);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- Security
alter table public.pitch_reports enable row level security;
revoke all on public.pitch_reports from anon, authenticated;
grant all on public.pitch_reports to service_role;
alter table public.predictions enable row level security;
revoke all on public.predictions from anon, authenticated;
grant all on public.predictions to service_role;
alter table public.match_summaries enable row level security;
revoke all on public.match_summaries from anon, authenticated;
grant all on public.match_summaries to service_role;
alter table public.training_plans enable row level security;
revoke all on public.training_plans from anon, authenticated;
grant all on public.training_plans to service_role;
alter table public.auctions enable row level security;
revoke all on public.auctions from anon, authenticated;
grant all on public.auctions to service_role;
alter table public.auction_players enable row level security;
revoke all on public.auction_players from anon, authenticated;
grant all on public.auction_players to service_role;
alter table public.ai_conversations enable row level security;
revoke all on public.ai_conversations from anon, authenticated;
grant all on public.ai_conversations to service_role;
alter table public.ai_messages enable row level security;
revoke all on public.ai_messages from anon, authenticated;
grant all on public.ai_messages to service_role;
grant select, insert, update, delete on public.pitch_reports to authenticated;
grant select, insert, update, delete on public.predictions to authenticated;
grant select, insert, update, delete on public.match_summaries to authenticated;
grant select, insert, update, delete on public.training_plans to authenticated;
grant select, insert, update, delete on public.auctions to authenticated;
grant select, insert, update, delete on public.auction_players to authenticated;
grant select, insert, update, delete on public.ai_conversations to authenticated;
grant select, insert, update, delete on public.ai_messages to authenticated;

create policy "read" on public.pitch_reports for select to authenticated
  using (created_by = auth.uid() or public.manages(created_by));
create policy "insert" on public.pitch_reports for insert to authenticated
  with check (created_by = auth.uid() and (match_id is null or exists (select 1 from public.matches m where m.id = match_id)));
create policy "update" on public.pitch_reports for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid() and (match_id is null or exists (select 1 from public.matches m where m.id = match_id)));
create policy "delete" on public.pitch_reports for delete to authenticated
  using (created_by = auth.uid());

create policy "read" on public.predictions for select to authenticated
  using (created_by = auth.uid() or public.manages(created_by));
create policy "insert" on public.predictions for insert to authenticated
  with check (created_by = auth.uid() and (match_id is null or exists (select 1 from public.matches m where m.id = match_id)));
create policy "update" on public.predictions for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid() and (match_id is null or exists (select 1 from public.matches m where m.id = match_id)));
create policy "delete" on public.predictions for delete to authenticated
  using (created_by = auth.uid());

create policy "read" on public.match_summaries for select to authenticated
  using (created_by = auth.uid() or public.manages(created_by));
create policy "insert" on public.match_summaries for insert to authenticated
  with check (created_by = auth.uid() and (match_id is null or exists (select 1 from public.matches m where m.id = match_id)));
create policy "update" on public.match_summaries for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid() and (match_id is null or exists (select 1 from public.matches m where m.id = match_id)));
create policy "delete" on public.match_summaries for delete to authenticated
  using (created_by = auth.uid());

create policy "read" on public.training_plans for select to authenticated
  using (created_by = auth.uid() or public.manages(created_by));
create policy "insert" on public.training_plans for insert to authenticated
  with check (created_by = auth.uid());
create policy "update" on public.training_plans for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "delete" on public.training_plans for delete to authenticated
  using (created_by = auth.uid());

create policy "read" on public.auctions for select to authenticated
  using (created_by = auth.uid() or public.manages(created_by));
create policy "insert" on public.auctions for insert to authenticated
  with check (created_by = auth.uid());
create policy "update" on public.auctions for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "delete" on public.auctions for delete to authenticated
  using (created_by = auth.uid());

create policy "read" on public.auction_players for select to authenticated
  using (exists (select 1 from public.auctions p where p.id = auction_id));
create policy "insert" on public.auction_players for insert to authenticated
  with check (exists (select 1 from public.auctions p where p.id = auction_id and p.created_by = auth.uid()));
create policy "update" on public.auction_players for update to authenticated
  using (exists (select 1 from public.auctions p where p.id = auction_id and p.created_by = auth.uid())) with check (exists (select 1 from public.auctions p where p.id = auction_id and p.created_by = auth.uid()));
create policy "delete" on public.auction_players for delete to authenticated
  using (exists (select 1 from public.auctions p where p.id = auction_id and p.created_by = auth.uid()));

create policy "read" on public.ai_conversations for select to authenticated
  using (created_by = auth.uid());
create policy "insert" on public.ai_conversations for insert to authenticated
  with check (created_by = auth.uid());
create policy "update" on public.ai_conversations for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "delete" on public.ai_conversations for delete to authenticated
  using (created_by = auth.uid());

create policy "read" on public.ai_messages for select to authenticated
  using (exists (select 1 from public.ai_conversations p where p.id = conversation_id));
create policy "insert" on public.ai_messages for insert to authenticated
  with check (exists (select 1 from public.ai_conversations p where p.id = conversation_id and p.created_by = auth.uid()));
create policy "update" on public.ai_messages for update to authenticated
  using (exists (select 1 from public.ai_conversations p where p.id = conversation_id and p.created_by = auth.uid())) with check (exists (select 1 from public.ai_conversations p where p.id = conversation_id and p.created_by = auth.uid()));
create policy "delete" on public.ai_messages for delete to authenticated
  using (exists (select 1 from public.ai_conversations p where p.id = conversation_id and p.created_by = auth.uid()));
