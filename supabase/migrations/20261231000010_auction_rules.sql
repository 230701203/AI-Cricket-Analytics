-- The database also refuses a purchase that breaks the budget or the squad limit.
create function public.check_auction_purchase() returns trigger
language plpgsql set search_path = '' as $$
declare
  _budget numeric;
  _spent numeric;
  _count int;
begin
  if not new.is_bought then return new; end if;
  -- Locking the auction stops two purchases passing the check at once.
  select budget into _budget from public.auctions where id = new.auction_id for update;
  select coalesce(sum(sold_price), 0), count(*) into _spent, _count
    from public.auction_players
    where auction_id = new.auction_id and is_bought and id <> new.id;
  if new.sold_price is null or new.sold_price < new.base_price then
    raise exception 'The price is below the base price';
  end if;
  if _spent + new.sold_price > _budget then raise exception 'Not enough budget left'; end if;
  if _count >= 25 then raise exception 'The squad is full'; end if;
  return new;
end $$;

create trigger check_auction_purchase before insert or update on public.auction_players
  for each row execute function public.check_auction_purchase();

revoke execute on function public.check_auction_purchase() from public, anon, authenticated;
