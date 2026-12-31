/** Rows behind the downloadable reports, all from imported matches. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Format } from "@/models/teamRepository";

export const reportTeamsQuery = queryOptions({
  queryKey: ["report", "teams"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("teams")
      .select("id, name")
      .eq("is_tracked", true)
      .order("name");
    if (error) throw error;
    return data;
  },
});

export function teamPlayersReportQuery(teamId: string, format: Format) {
  return queryOptions({
    queryKey: ["report", "players", teamId, format],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("player_leaderboard")
        .select("*")
        .eq("team_id", teamId)
        .eq("format", format)
        .order("runs", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function teamMatchesReportQuery(teamId: string, format: Format) {
  return queryOptions({
    queryKey: ["report", "results", teamId, format],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("matches")
        .select(
          "scheduled_at, result_text, home:teams!matches_home_team_id_fkey(name), away:teams!matches_away_team_id_fkey(name)",
        )
        .neq("source", "manual")
        .eq("format", format)
        .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
        .order("scheduled_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });
}
