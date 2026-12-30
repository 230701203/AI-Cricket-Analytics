-- Users, organisations and roles.

create type public.app_role as enum ('management', 'coach', 'analyst', 'player');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  -- Free-text label typed by the user. It grants nothing.
  organization text not null default '',
  -- Membership that grants access. Only an administrator can set it.
  organization_id uuid references public.organizations on delete set null,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- One role per user.
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users on delete cascade,
  role public.app_role not null default 'player'
);

create function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- True when the signed-in user is management in the same organisation as _owner.
create function public.manages(_owner uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_role(auth.uid(), 'management') and exists (
    select 1 from public.profiles me
    join public.profiles them on them.organization_id = me.organization_id
    where me.id = auth.uid() and them.id = _owner
  )
$$;

create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, organization)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80),
    left(coalesce(new.raw_user_meta_data ->> 'organization', ''), 120)
  );
  -- Any role in the sign-up metadata is ignored on purpose.
  insert into public.user_roles (user_id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Run from the Supabase SQL editor, for example:
--   select public.admin_set_role('coach@example.com', 'management', 'My Academy');
create function public.admin_set_role(_email text, _role public.app_role, _organization text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  _uid uuid;
  _org uuid;
begin
  select id into _uid from auth.users where lower(email) = lower(_email);
  if _uid is null then
    raise exception 'No account with email %', _email;
  end if;
  insert into public.user_roles (user_id, role) values (_uid, _role)
  on conflict (user_id) do update set role = excluded.role;
  if _organization is not null then
    insert into public.organizations (name) values (_organization) on conflict (name) do nothing;
    select id into _org from public.organizations where name = _organization;
    update public.profiles set organization_id = _org where id = _uid;
  end if;
end $$;

revoke all on function public.admin_set_role(text, public.app_role, text) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.has_role(uuid, public.app_role) from public, anon;
revoke all on function public.manages(uuid) from public, anon;
grant execute on function public.has_role(uuid, public.app_role), public.manages(uuid) to authenticated;

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

revoke all on public.organizations, public.profiles, public.user_roles from anon, authenticated;
grant select on public.organizations, public.profiles, public.user_roles to authenticated;
grant update (full_name, organization, avatar_url) on public.profiles to authenticated;
grant all on public.organizations, public.profiles, public.user_roles to service_role;

create policy "own organisation" on public.organizations for select to authenticated
  using (id in (select organization_id from public.profiles where id = auth.uid()));
create policy "read own or managed profiles" on public.profiles for select to authenticated
  using (id = auth.uid() or public.manages(id));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "read own role" on public.user_roles for select to authenticated
  using (user_id = auth.uid());
