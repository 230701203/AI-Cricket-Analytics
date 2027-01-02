/** Candidates for selection, and saving a chosen XI against one of your fixtures. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Candidate, Figures, Format, MatchLine } from "@/services/selection";

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

interface Row {
  matches: number | null;
  innings: number | null;
  runs: number | null;
  balls_faced: number | null;
  balls_bowled: number | null;
  wickets: number | null;
}
const figures = (r: Row, conceded: number): Figures => ({
  matches: r.matches ?? 0,
  innings: r.innings ?? 0,
  runs: r.runs ?? 0,
  ballsFaced: r.balls_faced ?? 0,
  ballsBowled: r.balls_bowled ?? 0,
  runsConceded: conceded,
  wickets: r.wickets ?? 0,
});

/** The team's players who have appeared in this format, with the date of their last match. */
export function candidatesQuery(teamId: string, format: Format) {
  return queryOptions({
    queryKey: ["selection", teamId, format],
    queryFn: async (): Promise<(Candidate & { lastPlayed: string })[]> => {
      const players = unwrap(
        await supabase.from("players").select("id, full_name, role").eq("team_id", teamId),
      )!;
      if (players.length === 0) return [];
      const ids = players.map((p) => p.id);
      const [form, career] = await Promise.all([
        supabase.from("player_form").select("*").eq("format", format).in("player_id", ids),
        supabase.from("player_stats").select("*").eq("format", format).in("player_id", ids),
      ]);
      const recent = unwrap(form)!;
      const all = unwrap(career)!;
      return players.flatMap((p) => {
        const r = recent.find((x) => x.player_id === p.id);
        const c = all.find((x) => x.player_id === p.id);
        if (!r || !c) return [];
        // The career view gives economy rather than runs conceded.
        const conceded = Math.round(((c.economy ?? 0) * (c.balls_bowled ?? 0)) / 6);
        return [
          {
            id: p.id,
            name: p.full_name,
            role: p.role,
            lastPlayed: r.last_played ?? "",
            career: figures(c, conceded),
            recent: figures(r, r.runs_conceded ?? 0),
          },
        ];
      });
    },
    staleTime: 5 * 60_000,
  });
}

/**
 * These players' match figures against one opponent or at one ground, over three years.
 * Read in pages because a whole squad can pass 1,000 rows.
 */
export function contextQuery(
  playerIds: string[],
  format: Format,
  filter: { opponentId: string } | { venueId: string },
) {
  return queryOptions({
    queryKey: ["selection", "context", playerIds, format, filter],
    queryFn: async (): Promise<MatchLine[]> => {
      const since = new Date();
      since.setFullYear(since.getFullYear() - 3);
      const all: MatchLine[] = [];
      for (let from = 0; ; from += 1000) {
        let query = supabase
          .from("player_match_stats")
          .select(
            "player_id, match_id, batted, runs, balls_faced, balls_bowled, runs_conceded, wickets, matches!inner(id)",
          )
          .in("player_id", playerIds)
          .eq("matches.format", format)
          .neq("matches.source", "manual")
          .gte("matches.scheduled_at", since.toISOString());
        query =
          "venueId" in filter
            ? query.eq("matches.venue_id", filter.venueId)
            : query.or(
                `home_team_id.eq.${filter.opponentId},away_team_id.eq.${filter.opponentId}`,
                { referencedTable: "matches" },
              );
        const rows = unwrap(await query.order("id").range(from, from + 999))!;
        all.push(...rows);
        if (rows.length < 1000) return all;
      }
    },
    staleTime: 5 * 60_000,
  });
}

/** Your own fixtures for this team that have not finished. */
export function openFixturesQuery(teamId: string, userId: string) {
  return queryOptions({
    queryKey: ["matches", "open", teamId, userId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("matches")
          .select(
            "id, scheduled_at, home:teams!matches_home_team_id_fkey(short_name), away:teams!matches_away_team_id_fkey(short_name)",
          )
          .eq("source", "manual")
          .eq("created_by", userId)
          .in("status", ["scheduled", "live"])
          .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
          .order("scheduled_at"),
      )!,
  });
}

export async function saveXI(input: {
  matchId: string;
  teamId: string;
  playerIds: string[];
  captainId: string | null;
  keeperId: string | null;
}) {
  // Upsert first, then drop anyone no longer picked, so a failure never leaves the team empty.
  unwrap(
    await supabase.from("match_squads").upsert(
      input.playerIds.map((player_id, i) => ({
        match_id: input.matchId,
        team_id: input.teamId,
        player_id,
        in_playing_xi: true,
        is_captain: player_id === input.captainId,
        is_wicketkeeper: player_id === input.keeperId,
        batting_order: i + 1,
      })),
      { onConflict: "match_id,player_id" },
    ),
  );
  unwrap(
    await supabase
      .from("match_squads")
      .delete()
      .eq("match_id", input.matchId)
      .eq("team_id", input.teamId)
      .not("player_id", "in", `(${input.playerIds.join(",")})`),
  );
}
