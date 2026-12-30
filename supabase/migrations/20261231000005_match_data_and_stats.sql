-- Columns needed for imported ball-by-ball data, and statistics computed from it.

alter table public.balls
  add column wides int not null default 0,
  add column noballs int not null default 0,
  add column byes int not null default 0,
  add column legbyes int not null default 0,
  add column penalty int not null default 0;

-- One row per player per innings, so high scores and fifties are right in Tests.
-- innings_number 0 marks an appearance in a match with no play.
alter table public.player_match_stats
  add column innings_number int not null default 0,
  add column batted boolean not null default false,
  drop constraint player_match_stats_match_id_player_id_key,
  add unique (match_id, player_id, innings_number);

-- The empty statistics tables become views, so figures can never drift from the matches.
drop table public.player_stats, public.player_phase_stats;

create view public.player_stats with (security_invoker = true) as
with rows as (
  select s.*, m.format from public.player_match_stats s
  join public.matches m on m.id = s.match_id
  where m.source <> 'manual' and m.scheduled_at >= now() - interval '3 years'
)
select
  player_id as id, player_id, 'last_3y'::public.stat_span as span, format,
  count(distinct match_id)::int as matches,
  (count(*) filter (where batted))::int as innings,
  sum(runs)::int as runs,
  sum(balls_faced)::int as balls_faced,
  max(runs)::int as high_score,
  round(sum(runs)::numeric / nullif(count(*) filter (where was_out), 0), 2) as batting_avg,
  round(sum(runs) * 100.0 / nullif(sum(balls_faced), 0), 2) as strike_rate,
  (count(*) filter (where runs between 50 and 99))::int as fifties,
  (count(*) filter (where runs >= 100))::int as hundreds,
  sum(wickets)::int as wickets,
  sum(balls_bowled)::int as balls_bowled,
  sum(runs_conceded)::int as runs_conceded,
  round(sum(runs_conceded) * 6.0 / nullif(sum(balls_bowled), 0), 2) as economy,
  round(sum(runs_conceded)::numeric / nullif(sum(wickets), 0), 2) as bowling_avg,
  coalesce((array_agg(wickets || '/' || runs_conceded order by wickets desc, runs_conceded)
    filter (where balls_bowled > 0))[1], '-') as best_bowling,
  sum(catches)::int as catches
from rows group by player_id, format;

-- Cricsheet has no bowling styles, so vs_type is 'all' until player profiles are added.
create view public.player_phase_stats with (security_invoker = true) as
with faced as (
  select b.batter_id as player_id, m.format, b.runs_off_bat, b.wides,
    (b.dismissed_player_id = b.batter_id) as out,
    case
      when m.format = 't20' then case when b.over_number < 6 then 'powerplay' when b.over_number < 16 then 'middle' else 'death' end
      else case when b.over_number < 10 then 'powerplay' when b.over_number < 40 then 'middle' else 'death' end
    end as phase
  from public.balls b
  join public.innings i on i.id = b.innings_id
  join public.matches m on m.id = i.match_id
  where m.format in ('t20', 'odi') and m.source <> 'manual'
    and m.scheduled_at >= now() - interval '3 years' and b.batter_id is not null
)
select
  player_id || ':' || format || ':' || phase as id, player_id, format, phase, 'all'::text as vs_type,
  sum(runs_off_bat)::int as runs,
  (count(*) filter (where wides = 0))::int as balls,
  round(sum(runs_off_bat) * 100.0 / nullif(count(*) filter (where wides = 0), 0), 2) as strike_rate,
  (count(*) filter (where out))::int as dismissals
from faced group by player_id, format, phase;

create view public.team_stats with (security_invoker = true) as
select t.id as team_id, m.format,
  count(*)::int as played,
  (count(*) filter (where m.winner_team_id = t.id))::int as won,
  (count(*) filter (where m.winner_team_id <> t.id))::int as lost,
  (count(*) filter (where m.winner_team_id is null))::int as no_winner
from public.teams t
join public.matches m on t.id in (m.home_team_id, m.away_team_id)
where m.status = 'completed' and m.source <> 'manual' and m.scheduled_at >= now() - interval '3 years'
group by t.id, m.format;

create view public.venue_stats with (security_invoker = true) as
select m.venue_id, m.format,
  count(*)::int as matches,
  round(avg(i.runs))::int as avg_first_innings
from public.matches m
join public.innings i on i.match_id = m.id and i.number = 1
where m.venue_id is not null and m.source <> 'manual' and m.scheduled_at >= now() - interval '3 years'
group by m.venue_id, m.format;

revoke all on public.player_stats, public.player_phase_stats, public.team_stats, public.venue_stats from anon, authenticated;
grant select on public.player_stats, public.player_phase_stats, public.team_stats, public.venue_stats to authenticated, service_role;
