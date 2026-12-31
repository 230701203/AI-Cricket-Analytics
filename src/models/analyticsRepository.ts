/** Summaries and rankings for the dashboard and analytics pages, all from imported matches. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Format } from "@/models/teamRepository";

const staleTime = 5 * 60_000;

export const overviewQuery = queryOptions({
  queryKey: ["db", "overview"],
  queryFn: async () => {
    const imported = () =>
      supabase.from("matches").select("*", { count: "exact", head: true }).neq("source", "manual");
    const [matches, players, latest] = await Promise.all([
      imported(),
      supabase.from("players").select("*", { count: "exact", head: true }),
      supabase
        .from("matches")
        .select("scheduled_at")
        .neq("source", "manual")
        .order("scheduled_at", { ascending: false })
        .limit(1),
    ]);
    const error = matches.error ?? players.error ?? latest.error;
    if (error) throw error;
    return {
      matches: matches.count ?? 0,
      players: players.count ?? 0,
      latest: latest.data?.[0]?.scheduled_at ?? null,
    };
  },
  staleTime,
});

export function recentResultsQuery(format: Format) {
  return queryOptions({
    queryKey: ["db", "recent", format],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("matches")
        .select(
          "id, scheduled_at, result_text, home:teams!matches_home_team_id_fkey(name), away:teams!matches_away_team_id_fkey(name)",
        )
        .neq("source", "manual")
        .eq("format", format)
        .order("scheduled_at", { ascending: false })
        .limit(6);
      if (error) throw error;
      return data;
    },
    staleTime,
  });
}

export function leadersQuery(format: Format, by: "runs" | "wickets", teamId: string | null) {
  return queryOptions({
    queryKey: ["db", "leaders", format, by, teamId],
    queryFn: async () => {
      let query = supabase.from("player_leaderboard").select("*").eq("format", format).gt(by, 0);
      if (teamId) query = query.eq("team_id", teamId);
      const { data, error } = await query
        .order(by, { ascending: false })
        .order("matches")
        .limit(10);
      if (error) throw error;
      return data;
    },
    staleTime,
  });
}

/** The most used grounds for a format, with the average first-innings total at each. */
export function venueAveragesQuery(format: Format) {
  return queryOptions({
    queryKey: ["db", "venue-averages", format],
    queryFn: async () => {
      const { data: stats, error } = await supabase
        .from("venue_stats")
        .select("*")
        .eq("format", format)
        .order("matches", { ascending: false })
        .limit(10);
      if (error) throw error;
      const ids = stats.flatMap((s) => (s.venue_id ? [s.venue_id] : []));
      const { data: venues, error: venueError } = await supabase
        .from("venues")
        .select("id, name")
        .in("id", ids);
      if (venueError) throw venueError;
      return stats.map((s) => ({
        name: venues.find((v) => v.id === s.venue_id)?.name ?? "Unknown ground",
        matches: s.matches ?? 0,
        average: s.avg_first_innings ?? 0,
      }));
    },
    staleTime,
  });
}

/** Win percentage of each tracked team in a format. */
export function winRatesQuery(format: Format) {
  return queryOptions({
    queryKey: ["db", "win-rates", format],
    queryFn: async () => {
      const [teams, stats] = await Promise.all([
        supabase.from("teams").select("id, name, short_name").eq("is_tracked", true).order("name"),
        supabase.from("team_stats").select("*").eq("format", format),
      ]);
      if (teams.error) throw teams.error;
      if (stats.error) throw stats.error;
      return teams.data.flatMap((t) => {
        const s = stats.data.find((row) => row.team_id === t.id);
        return s?.played
          ? [
              {
                name: t.short_name,
                played: s.played,
                winRate: Math.round(((s.won ?? 0) * 100) / s.played),
              },
            ]
          : [];
      });
    },
    staleTime,
  });
}
