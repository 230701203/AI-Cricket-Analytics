-- For matches scored in the app, innings totals are always worked out from the balls,
-- so they cannot drift. Imported matches keep the totals from the source file.
create function public.recount_innings() returns trigger
language plpgsql set search_path = '' as $$
declare
  _innings uuid := coalesce(new.innings_id, old.innings_id);
begin
  update public.innings i set
    runs = t.runs, wickets = t.wickets, balls = t.balls, extras = t.extras
  from (
    select
      coalesce(sum(runs_off_bat + extra_runs), 0) as runs,
      least(count(*) filter (where is_wicket), 10) as wickets,
      count(*) filter (where wides = 0 and noballs = 0) as balls,
      coalesce(sum(extra_runs), 0) as extras
    from public.balls where innings_id = _innings
  ) t, public.matches m
  where i.id = _innings and m.id = i.match_id and m.source = 'manual';
  return null;
end $$;

create trigger recount_innings after insert or update or delete on public.balls
  for each row execute function public.recount_innings();

revoke execute on function public.recount_innings() from public, anon, authenticated;

-- Two taps must not record the same delivery twice.
create unique index balls_delivery_key on public.balls (innings_id, over_number, ball_number);
