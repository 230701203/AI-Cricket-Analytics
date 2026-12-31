/** Practice auctions stored in Supabase. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { TablesInsert } from "@/lib/supabase/types";

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

export const auctionsQuery = queryOptions({
  queryKey: ["auction", "list"],
  queryFn: async () =>
    unwrap(await supabase.from("auctions").select("*").order("created_at", { ascending: false }))!,
});

export function lotsQuery(auctionId: string) {
  return queryOptions({
    queryKey: ["auction", "lots", auctionId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("auction_players")
          .select("*, players(full_name, role)")
          .eq("auction_id", auctionId)
          .order("predicted_value", { ascending: false }),
      )!,
  });
}

export async function createAuction(input: { name: string; budget: number }) {
  return unwrap(await supabase.from("auctions").insert(input).select("id").single())!.id;
}

export async function deleteAuction(id: string) {
  unwrap(await supabase.from("auctions").delete().eq("id", id));
}

export async function addLots(lots: TablesInsert<"auction_players">[]) {
  unwrap(
    await supabase
      .from("auction_players")
      .upsert(lots, { onConflict: "auction_id,player_id", ignoreDuplicates: true }),
  );
}

export async function removeLot(id: string) {
  unwrap(await supabase.from("auction_players").delete().eq("id", id));
}

/** A price buys the player; null releases them. */
export async function setSale(input: { id: string; price: number | null }) {
  unwrap(
    await supabase
      .from("auction_players")
      .update({ is_bought: input.price !== null, sold_price: input.price })
      .eq("id", input.id),
  );
}
