-- Cricsheet does not say what kind of player someone is, so the role is estimated
-- from what they did in the imported matches. The importer runs this after each load.

alter table public.players add column last_played date;

create function public.refresh_player_profiles() returns void
language sql set search_path = '' as $$
  with appearances as (
    select s.player_id,
      count(distinct s.match_id) as matches,
      sum(s.balls_bowled) as balls_bowled,
      max(m.scheduled_at)::date as last_played
    from public.player_match_stats s
    join public.matches m on m.id = s.match_id
    where m.source <> 'manual' and m.scheduled_at >= now() - interval '3 years'
    group by s.player_id
  ),
  -- Order in which each batter first appeared in an innings (1 and 2 are the openers).
  arrivals as (
    select b.innings_id, c.player_id, min(b.over_number * 1000 + b.ball_number * 2 + c.end_no) as at
    from public.balls b
    cross join lateral (values (b.batter_id, 0), (b.non_striker_id, 1)) as c(player_id, end_no)
    where c.player_id is not null
    group by b.innings_id, c.player_id
  ),
  positions as (
    select player_id, avg(position) as position
    from (
      select player_id, row_number() over (partition by innings_id order by at) as position from arrivals
    ) x
    group by player_id
  ),
  keepers as (
    select distinct fielder_id as player_id from public.balls
    where wicket_type = 'stumped' and fielder_id is not null
  )
  update public.players p set
    last_played = a.last_played,
    role = (case
      when k.player_id is not null then 'wicketkeeper'
      -- "Bowls" means at least two overs a match on average.
      when a.balls_bowled >= 12 * a.matches and pos.position <= 7 then 'all-rounder'
      when a.balls_bowled >= 12 * a.matches then 'bowler'
      when pos.position <= 7 then 'batter'
      when a.balls_bowled > 0 then 'bowler'
    end)::public.player_role
  from appearances a
  left join positions pos on pos.player_id = a.player_id
  left join keepers k on k.player_id = a.player_id
  where p.id = a.player_id;
$$;

revoke execute on function public.refresh_player_profiles() from public, anon, authenticated;
grant execute on function public.refresh_player_profiles() to service_role;

select public.refresh_player_profiles();
