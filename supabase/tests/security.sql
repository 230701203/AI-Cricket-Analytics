\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = warning;

create function pg_temp.check(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', label; end if;
  raise warning 'ok - %', label;
end $$;
-- Runs a statement and reports whether the database refused it.
create function pg_temp.denied(stmt text) returns boolean language plpgsql as $$
declare n bigint;
begin
  execute stmt;
  get diagnostics n = row_count;
  return n = 0;
exception when insufficient_privilege or check_violation then
  return true;
end $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@x.test', '{"full_name":"Alice","role":"management"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@x.test', '{"full_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'mgr@x.test', '{}');

select pg_temp.check('sign-up cannot choose its own role',
  (select role from public.user_roles where user_id = '00000000-0000-0000-0000-00000000000a') = 'player');
select pg_temp.check('five tracked teams seeded', (select count(*) from public.teams where is_tracked) = 5);

select public.admin_set_role('alice@x.test', 'coach', 'Academy');
select public.admin_set_role('mgr@x.test', 'management', 'Academy');

insert into public.matches (id, created_by, home_team_id, away_team_id, source, external_id)
select '00000000-0000-0000-0000-0000000000f1', null, a.id, b.id, 'cricsheet', '1'
from public.teams a, public.teams b where a.short_name = 'IND' and b.short_name = 'AUS';

-- Alice
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
insert into public.matches (id, home_team_id, away_team_id)
select '00000000-0000-0000-0000-0000000000a1', a.id, b.id
from public.teams a, public.teams b where a.short_name = 'IND' and b.short_name = 'ENG';
insert into public.ai_conversations (title) values ('private');

select pg_temp.check('user sees official and own matches', (select count(*) from public.matches) = 2);
select pg_temp.check('user cannot promote themselves',
  pg_temp.denied($q$update public.user_roles set role = 'management'$q$));
select pg_temp.check('user cannot join an organisation',
  pg_temp.denied($q$update public.profiles set organization_id = null$q$));
select pg_temp.check('user cannot call admin_set_role',
  pg_temp.denied($q$select public.admin_set_role('alice@x.test', 'management')$q$));
select pg_temp.check('user can rename themselves',
  not pg_temp.denied($q$update public.profiles set full_name = 'Alice A' where id = auth.uid()$q$));
select pg_temp.check('user cannot edit official match',
  pg_temp.denied($q$update public.matches set result_text = 'x' where source = 'cricsheet'$q$));
select pg_temp.check('user cannot forge an official match',
  pg_temp.denied($q$insert into public.matches (home_team_id, away_team_id, source)
    select home_team_id, away_team_id, 'cricsheet' from public.matches limit 1$q$));
select pg_temp.check('user cannot write reference data',
  pg_temp.denied($q$update public.teams set name = 'x'$q$));

-- Bob: unrelated user
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.check('others cannot see my match', (select count(*) from public.matches) = 1);
select pg_temp.check('others cannot see my profile', (select count(*) from public.profiles) = 1);
select pg_temp.check('others cannot see my chats', (select count(*) from public.ai_conversations) = 0);
select pg_temp.check('others cannot score my match',
  pg_temp.denied($q$insert into public.innings (match_id, number, batting_team_id, bowling_team_id)
    select '00000000-0000-0000-0000-0000000000a1', 1, a.id, b.id
    from public.teams a, public.teams b where a.short_name = 'IND' and b.short_name = 'ENG'$q$));

-- Manager in Alice's organisation
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
select pg_temp.check('management reads organisation matches', (select count(*) from public.matches) = 2);
select pg_temp.check('management cannot change them',
  pg_temp.denied($q$delete from public.matches where source = 'manual'$q$));
select pg_temp.check('management cannot read chats', (select count(*) from public.ai_conversations) = 0);

-- Coach sign-up with details, and a guest
reset role;
insert into auth.users (id, email, raw_user_meta_data, is_anonymous) values
  ('00000000-0000-0000-0000-00000000000d', 'coach@x.test',
   '{"full_name":"Cara","role":"coach","date_of_birth":"1990-05-01","city":"Pune","experience_years":"6"}', false),
  ('00000000-0000-0000-0000-00000000000e', null, '{"role":"coach","date_of_birth":"not a date"}', true);
select pg_temp.check('coach sign-up keeps its details', (
  select r.role = 'coach' and p.city = 'Pune' and p.experience_years = 6 and p.date_of_birth = '1990-05-01'
  from public.profiles p join public.user_roles r on r.user_id = p.id
  where p.id = '00000000-0000-0000-0000-00000000000d'));
select pg_temp.check('guests are always guests',
  (select role from public.user_roles where user_id = '00000000-0000-0000-0000-00000000000e') = 'guest');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000e', false);
select set_config('request.jwt.claims', '{"is_anonymous": true}', false);
select pg_temp.check('guests can look around', (select count(*) from public.teams) > 0);
select pg_temp.check('guests cannot save a match',
  pg_temp.denied($q$insert into public.matches (home_team_id, away_team_id)
    select a.id, b.id from public.teams a, public.teams b where a.short_name = 'IND' and b.short_name = 'ENG'$q$));
select pg_temp.check('guests cannot save a chat',
  pg_temp.denied($q$insert into public.ai_conversations (title) values ('x')$q$));
select public.set_my_role('coach');
select pg_temp.check('guests cannot become coaches',
  (select role from public.user_roles where user_id = auth.uid()) = 'guest');
select pg_temp.check('nobody can make themselves management',
  pg_temp.denied($q$update public.user_roles set role = 'management'$q$));
select pg_temp.check('guests can save their own game',
  not pg_temp.denied($q$insert into public.game_profiles (name) values ('Ravi')$q$)
  and not pg_temp.denied($q$insert into public.game_matches (played_on, runs) values (current_date, 20)$q$));
select pg_temp.check('guest questions stop at ten a day',
  (select count(*) filter (where public.use_guest_ai()) from generate_series(1, 12)) = 10);
select pg_temp.check('guests cannot reset their count',
  pg_temp.denied('delete from public.guest_ai_usage'));
select set_config('request.jwt.claims', '', false);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.check('game details are private',
  (select count(*) from public.game_profiles) = 0 and (select count(*) from public.game_matches) = 0);

reset role;
set role anon;
select pg_temp.check('signed-out visitors read nothing',
  pg_temp.denied('select * from public.players') and pg_temp.denied('select * from public.matches'));
