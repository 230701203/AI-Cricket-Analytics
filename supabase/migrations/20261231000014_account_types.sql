-- Coach, player and guest accounts, with more detail about the person.

alter table public.profiles
  add column date_of_birth date check (date_of_birth > '1900-01-01'),
  add column city text not null default '' check (length(city) <= 80),
  add column experience_years int check (experience_years between 0 and 70),
  add column level text not null default '' check (length(level) <= 40),
  -- Players only.
  add column playing_role text not null default '' check (length(playing_role) <= 40),
  add column batting_style text not null default '' check (length(batting_style) <= 40),
  add column bowling_style text not null default '' check (length(bowling_style) <= 40),
  -- Coaches only.
  add column age_group text not null default '' check (length(age_group) <= 40);

grant update (date_of_birth, city, experience_years, level, playing_role, batting_style,
  bowling_style, age_group) on public.profiles to authenticated;

-- Sign-up details are typed by the user, so anything unreadable is dropped rather than failing.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}');
  guest boolean := coalesce(new.is_anonymous, false);
  born date;
  years int;
begin
  begin
    born := (m ->> 'date_of_birth')::date;
    if born <= '1900-01-01' or born > current_date then born := null; end if;
  exception when others then born := null;
  end;
  if m ->> 'experience_years' ~ '^[0-9]{1,2}$' and (m ->> 'experience_years')::int <= 70 then
    years := (m ->> 'experience_years')::int;
  end if;

  insert into public.profiles (id, full_name, organization, date_of_birth, city, experience_years,
    level, playing_role, batting_style, bowling_style, age_group)
  values (
    new.id,
    case when guest then 'Guest' else left(coalesce(m ->> 'full_name', ''), 80) end,
    left(coalesce(m ->> 'organization', ''), 120),
    born,
    left(coalesce(m ->> 'city', ''), 80),
    years,
    left(coalesce(m ->> 'level', ''), 40),
    left(coalesce(m ->> 'playing_role', ''), 40),
    left(coalesce(m ->> 'batting_style', ''), 40),
    left(coalesce(m ->> 'bowling_style', ''), 40),
    left(coalesce(m ->> 'age_group', ''), 40)
  );
  -- Only coach or player can be chosen. Neither gives access to anyone else's data.
  insert into public.user_roles (user_id, role) values (
    new.id,
    case
      when guest then 'guest'
      when m ->> 'role' = 'coach' then 'coach'
      else 'player'
    end::public.app_role
  );
  return new;
end $$;

-- Lets a coach or player correct their account type. Other roles are set by an administrator.
create function public.set_my_role(_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if _role not in ('coach', 'player') then
    raise exception 'Choose coach or player';
  end if;
  update public.user_roles set role = _role
  where user_id = auth.uid() and role in ('coach', 'player');
end $$;
revoke all on function public.set_my_role(public.app_role) from public, anon;
grant execute on function public.set_my_role(public.app_role) to authenticated;

-- Guests can look around but cannot save anything.
do $$
declare
  t text;
  member constant text :=
    $q$coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'is_anonymous', 'false') <> 'true'$q$;
begin
  foreach t in array array['profiles', 'tournaments', 'tournament_teams', 'matches', 'match_squads',
    'innings', 'balls', 'pitch_reports', 'predictions', 'match_summaries', 'training_plans',
    'auctions', 'auction_players', 'ai_conversations', 'ai_messages']
  loop
    execute format('create policy "no guest insert" on public.%I as restrictive for insert to authenticated with check (%s)', t, member);
    execute format('create policy "no guest update" on public.%I as restrictive for update to authenticated using (%s)', t, member);
    execute format('create policy "no guest delete" on public.%I as restrictive for delete to authenticated using (%s)', t, member);
  end loop;
end $$;
