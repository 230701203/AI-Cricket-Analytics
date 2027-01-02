-- One player's phase figures and dismissals read only that player's deliveries.
create index balls_batter_idx on public.balls (batter_id);
create index balls_dismissed_idx on public.balls (dismissed_player_id) where dismissed_player_id is not null;
