/** Data for player development, and saved training plans. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/types";
import type { Format } from "@/models/teamRepository";

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

/** Everyone's figures in a format, used as the comparison group. */
export function peersQuery(format: Format) {
  return queryOptions({
    queryKey: ["development", "peers", format],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("player_leaderboard")
          .select(
            "player_id, innings, batting_avg, strike_rate, balls_bowled, economy, bowling_avg",
          )
          .eq("format", format)
          .order("player_id")
          .limit(1000),
      )!,
    staleTime: 5 * 60_000,
  });
}

/** How the player has been getting out in this format. */
export function dismissalsQuery(playerId: string, format: Format) {
  return queryOptions({
    queryKey: ["development", "dismissals", playerId, format],
    queryFn: async () => {
      const rows = unwrap(
        await supabase
          .from("balls")
          .select("wicket_type, innings!inner(matches!inner(format, source))")
          .eq("dismissed_player_id", playerId)
          .eq("innings.matches.format", format)
          .neq("innings.matches.source", "manual"),
      )!;
      const counts: Record<string, number> = {};
      for (const r of rows) {
        const kind = r.wicket_type ?? "other";
        counts[kind] = (counts[kind] ?? 0) + 1;
      }
      return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    },
    staleTime: 5 * 60_000,
  });
}

export function trainingPlansQuery(playerId: string) {
  return queryOptions({
    queryKey: ["development", "plans", playerId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("training_plans")
          .select("id, plan, progress, created_at")
          .eq("player_id", playerId)
          .order("created_at", { ascending: false }),
      )!,
  });
}

export async function savePlan(input: { player_id: string; plan: NonNullable<Json> }) {
  unwrap(await supabase.from("training_plans").insert(input));
}

export async function setProgress(input: { id: string; progress: number }) {
  unwrap(
    await supabase.from("training_plans").update({ progress: input.progress }).eq("id", input.id),
  );
}

export async function deletePlan(id: string) {
  unwrap(await supabase.from("training_plans").delete().eq("id", id));
}
