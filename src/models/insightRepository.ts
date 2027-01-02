/** Results used for match-up and pitch analysis, the AI call, and saved analyses. */
import { queryOptions } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import type { Json, TablesInsert } from "@/lib/supabase/types";
import type { Format } from "@/models/teamRepository";

const COLUMNS = "winner_team_id, venue_id, innings(number, batting_team_id, runs)";

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

const finished = (format: Format) =>
  supabase
    .from("matches")
    .select(COLUMNS)
    .neq("source", "manual")
    .eq("format", format)
    .eq("status", "completed");

export function teamResultsQuery(teamId: string, format: Format) {
  return queryOptions({
    queryKey: ["insight", "team", teamId, format],
    queryFn: async () =>
      unwrap(
        await finished(format)
          .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
          .order("scheduled_at", { ascending: false })
          .limit(200),
      )!,
    staleTime: 5 * 60_000,
  });
}

export function headToHeadQuery(a: string, b: string, format: Format) {
  return queryOptions({
    queryKey: ["insight", "h2h", a, b, format],
    queryFn: async () =>
      unwrap(
        await finished(format)
          .or(
            `and(home_team_id.eq.${a},away_team_id.eq.${b}),and(home_team_id.eq.${b},away_team_id.eq.${a})`,
          )
          .order("scheduled_at", { ascending: false }),
      )!,
    staleTime: 5 * 60_000,
  });
}

export function venueResultsQuery(venueId: string, format: Format) {
  return queryOptions({
    queryKey: ["insight", "venue", venueId, format],
    queryFn: async () => unwrap(await finished(format).eq("venue_id", venueId))!,
    staleTime: 5 * 60_000,
  });
}

/** Asks the `ai` Edge Function, which holds the API key. */
export async function askAi(
  task: "matchup" | "pitch" | "training" | "chat" | "summary" | "auction" | "mygame",
  data: unknown,
) {
  const res = await supabase.functions.invoke<{ text: string; model: string }>("ai", {
    body: { task, data },
  });
  if (res.error) {
    // The function explains failures in its response body.
    const detail =
      res.error instanceof FunctionsHttpError
        ? await res.error.context.json().catch(() => null)
        : null;
    throw new Error(detail?.error ?? "Could not reach the AI service.");
  }
  return res.data!;
}

export async function savePrediction(row: {
  inputs: NonNullable<Json>;
  output: NonNullable<Json>;
  factors: NonNullable<Json>;
  model_version: string;
}) {
  unwrap(await supabase.from("predictions").insert({ kind: "winner", ...row }));
}

export async function savePitchReport(row: TablesInsert<"pitch_reports">) {
  unwrap(await supabase.from("pitch_reports").insert(row));
}

export const savedPitchReportsQuery = queryOptions({
  queryKey: ["insight", "pitch-reports"],
  queryFn: async () =>
    unwrap(
      await supabase
        .from("pitch_reports")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5),
    )!,
});
