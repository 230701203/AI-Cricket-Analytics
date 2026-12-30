/** Teams, squads and statistics read from Supabase (filled by the Cricsheet import). */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

export type Format = Database["public"]["Enums"]["cricket_format"];
export type PlayerRole = Database["public"]["Enums"]["player_role"];
type Views = Database["public"]["Views"];

export const FORMAT_LABELS: Record<Format, string> = { t20: "T20I", odi: "ODI", test: "Test" };

export const trackedTeamsQuery = queryOptions({
  queryKey: ["db", "teams"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("teams")
      .select("id, name, short_name, flag")
      .eq("is_tracked", true)
      .order("name");
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60_000,
});

export function teamRecordQuery(teamId: string) {
  return queryOptions({
    queryKey: ["db", "team-record", teamId],
    queryFn: async () => {
      const { data, error } = await supabase.from("team_stats").select("*").eq("team_id", teamId);
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60_000,
  });
}

export interface SquadPlayer {
  id: string;
  name: string;
  role: PlayerRole | null;
  lastPlayed: string | null;
  stats: Partial<Record<Format, Views["player_stats"]["Row"]>>;
}

/** Everyone whose most recent imported match was for this team, with per-format figures. */
export function squadQuery(teamId: string) {
  return queryOptions({
    queryKey: ["db", "squad", teamId],
    queryFn: async (): Promise<SquadPlayer[]> => {
      const { data: players, error } = await supabase
        .from("players")
        .select("id, full_name, role, last_played")
        .eq("team_id", teamId)
        .order("full_name");
      if (error) throw error;
      if (players.length === 0) return [];
      const { data: stats, error: statsError } = await supabase
        .from("player_stats")
        .select("*")
        .in(
          "player_id",
          players.map((p) => p.id),
        );
      if (statsError) throw statsError;
      return players.map((p) => ({
        id: p.id,
        name: p.full_name,
        role: p.role,
        lastPlayed: p.last_played,
        stats: Object.fromEntries(
          stats.filter((s) => s.player_id === p.id).map((s) => [s.format, s]),
        ),
      }));
    },
    staleTime: 5 * 60_000,
  });
}

export function phaseStatsQuery(playerId: string) {
  return queryOptions({
    queryKey: ["db", "phases", playerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("player_phase_stats")
        .select("*")
        .eq("player_id", playerId);
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60_000,
  });
}
