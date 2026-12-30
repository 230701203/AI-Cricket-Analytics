-- Each player's last ten matches per format, used for team selection.
create view public.player_form with (security_invoker = true) as
with per_match as (
  select s.player_id, m.format, m.id as match_id, m.scheduled_at,
    sum(s.runs) as runs, sum(s.balls_faced) as balls_faced,
    count(*) filter (where s.batted) as innings,
    sum(s.balls_bowled) as balls_bowled, sum(s.runs_conceded) as runs_conceded,
    sum(s.wickets) as wickets
  from public.player_match_stats s
  join public.matches m on m.id = s.match_id
  where m.source <> 'manual' and m.scheduled_at >= now() - interval '3 years'
  group by s.player_id, m.format, m.id, m.scheduled_at
), recent as (
  select *, row_number() over (partition by player_id, format order by scheduled_at desc) as n
  from per_match
)
select player_id, format,
  max(scheduled_at)::date as last_played,
  count(*)::int as matches,
  sum(innings)::int as innings,
  sum(runs)::int as runs,
  sum(balls_faced)::int as balls_faced,
  sum(balls_bowled)::int as balls_bowled,
  sum(runs_conceded)::int as runs_conceded,
  sum(wickets)::int as wickets
from recent
where n <= 10
group by player_id, format;

revoke all on public.player_form from anon, authenticated;
grant select on public.player_form to authenticated, service_role;
