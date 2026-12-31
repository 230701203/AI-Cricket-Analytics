\set ON_ERROR_STOP on
set client_min_messages = warning;
create function pg_temp.check(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', label; end if;
  raise warning 'ok - %', label;
end $$;
grant execute on all functions in schema pg_temp to authenticated;

begin;
insert into auth.users (id, email) values ('99999999-0000-0000-0000-000000000009', 'scorer@example.com');
set local request.jwt.claim.sub = '99999999-0000-0000-0000-000000000009';
set local request.jwt.claims = '{"sub":"99999999-0000-0000-0000-000000000009"}';
set local role authenticated;
insert into public.matches (id, home_team_id, away_team_id)
select '88888888-0000-0000-0000-000000000008',
  (select id from public.teams where name = 'India'), (select id from public.teams where name = 'England');
insert into public.innings (id, match_id, number, batting_team_id, bowling_team_id)
select '77777777-0000-0000-0000-000000000007', m.id, 1, m.home_team_id, m.away_team_id
from public.matches m where m.id = '88888888-0000-0000-0000-000000000008';
insert into public.balls (innings_id, over_number, ball_number, runs_off_bat) values ('77777777-0000-0000-0000-000000000007', 0, 1, 4);
insert into public.balls (innings_id, over_number, ball_number, extra_runs, wides) values ('77777777-0000-0000-0000-000000000007', 0, 2, 1, 1);
select pg_temp.check('the owner can score, and totals follow the balls',
  (select (runs, balls, extras) = (5, 1, 1) from public.innings where id = '77777777-0000-0000-0000-000000000007'));
delete from public.balls where innings_id = '77777777-0000-0000-0000-000000000007' and ball_number = 2;
select pg_temp.check('undo lowers the totals',
  (select (runs, extras) = (4, 0) from public.innings where id = '77777777-0000-0000-0000-000000000007'));
insert into public.auctions (id, name, budget) values ('66666666-0000-0000-0000-000000000006', 'Practice', 10);
insert into public.auction_players (auction_id, player_id)
select '66666666-0000-0000-0000-000000000006', id from public.players limit 1;
do $$ begin
  insert into public.players (full_name) values ('x');
exception when others then null; end $$;
do $$ begin
  update public.auction_players set is_bought = true, sold_price = 11 where auction_id = '66666666-0000-0000-0000-000000000006';
  if found then raise exception 'FAILED: overspend was accepted'; end if;
exception when others then
  if sqlerrm like 'FAILED%' then raise; end if;
end $$;
select pg_temp.check('an overspend is refused', not exists (select 1 from public.auction_players where is_bought));
rollback;
