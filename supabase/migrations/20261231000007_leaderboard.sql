-- Player figures with names, for the five tracked teams, so rankings can be sorted in the database.
create view public.player_leaderboard with (security_invoker = true) as
select s.*, p.full_name, p.team_id, p.role, t.name as team_name
from public.player_stats s
join public.players p on p.id = s.player_id
join public.teams t on t.id = p.team_id
where t.is_tracked;

revoke all on public.player_leaderboard from anon, authenticated;
grant select on public.player_leaderboard to authenticated, service_role;
