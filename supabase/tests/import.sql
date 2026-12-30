\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = warning;
create function pg_temp.check(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', label; end if;
  raise warning 'ok - %', label;
end $$;
grant execute on all functions in schema pg_temp to authenticated;

set role authenticated;
select pg_temp.check('running the import twice does not duplicate',
  (select count(*) from public.matches where external_id = '900001') = 1
  and (select count(*) from public.balls) = 7);
select pg_temp.check('innings totals include extras, not the super over',
  (select array_agg(runs order by number) from public.innings) = '{14,1}');
select pg_temp.check('batting figures: wides are not balls faced, byes are not batter runs',
  (select (runs, balls_faced, high_score, strike_rate) = (10, 4, 10, 250.00::numeric)
   from public.player_stats s join public.players p on p.id = s.player_id where p.cricsheet_id = 'aaaa0001'));
select pg_temp.check('bowling figures exclude byes and count only legal balls',
  (select (balls_bowled, runs_conceded, wickets) = (3, 12, 1)
   from public.player_stats s join public.players p on p.id = s.player_id where p.cricsheet_id = 'bbbb0002'));
select pg_temp.check('run outs are not credited to the bowler',
  (select wickets = 0 from public.player_stats s join public.players p on p.id = s.player_id where p.cricsheet_id = 'aaaa0003'));
select pg_temp.check('catches are counted',
  (select catches = 1 from public.player_stats s join public.players p on p.id = s.player_id where p.cricsheet_id = 'bbbb0003'));
select pg_temp.check('phase view reads the balls', (select sum(runs) from public.player_phase_stats) = 11);
select pg_temp.check('team and venue views',
  (select sum(won) from public.team_stats) = 1 and (select avg_first_innings from public.venue_stats) = 14);
select pg_temp.check('opponents are stored but not tracked',
  (select not is_tracked from public.teams where name = 'Ireland'));
select pg_temp.check('roles and last match are estimated from the matches',
  (select (role::text, last_played) = ('batter', date '2026-03-01') from public.players where cricsheet_id = 'aaaa0001')
  and (select role::text = 'bowler' from public.players where cricsheet_id = 'aaaa0003'));
select pg_temp.check('a signed-in user cannot recompute profiles',
  not has_function_privilege('authenticated', 'public.refresh_player_profiles()', 'execute'));
select pg_temp.check('leaderboard lists tracked teams only',
  (select count(*) > 0 and bool_and(team_name = 'India') from public.player_leaderboard));
select pg_temp.check('recent form covers imported matches per format',
  (select count(*) > 0 and bool_and(matches between 1 and 10) from public.player_form));
