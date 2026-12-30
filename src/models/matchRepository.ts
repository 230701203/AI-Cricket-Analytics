/** Fixtures, scoring and tournaments stored in Supabase. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Database, Tables, TablesInsert } from "@/lib/supabase/types";
import type { Format } from "@/models/teamRepository";

export type MatchRow = Tables<"matches">;
export type InningsRow = Tables<"innings">;
export type BallRow = Tables<"balls">;
type Status = Database["public"]["Enums"]["match_status"];

export const OVERS: Record<Format, number | null> = { t20: 20, odi: 50, test: null };

const LIST =
  "*, home:teams!matches_home_team_id_fkey(id, name, short_name, flag), away:teams!matches_away_team_id_fkey(id, name, short_name, flag), venue:venues(name), tournament:tournaments(name), innings(*)";

/** Throws Supabase errors so React Query can show them. */
function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

/** "mine" are fixtures created in the app; "results" are imported internationals. */
export function matchListQuery(kind: "mine" | "results", format: Format, page: number) {
  return queryOptions({
    queryKey: ["matches", "list", kind, format, page],
    queryFn: async () => {
      let query = supabase.from("matches").select(LIST);
      query =
        kind === "mine"
          ? query.eq("source", "manual")
          : query.neq("source", "manual").eq("format", format);
      return unwrap(
        await query
          .order("scheduled_at", { ascending: false })
          .order("id")
          .range(page * 20, page * 20 + 19),
      )!;
    },
  });
}

export type MatchDetail = NonNullable<Awaited<ReturnType<typeof fetchMatch>>>;

async function fetchMatch(id: string) {
  return unwrap(await supabase.from("matches").select(LIST).eq("id", id).maybeSingle());
}

export function matchDetailQuery(id: string) {
  return queryOptions({ queryKey: ["matches", "one", id], queryFn: () => fetchMatch(id) });
}

/** Every delivery of an innings, read in pages because a Test innings can pass 1,000. */
export function ballsQuery(inningsId: string) {
  return queryOptions({
    queryKey: ["matches", "balls", inningsId],
    queryFn: async () => {
      const all: BallRow[] = [];
      for (let from = 0; ; from += 1000) {
        const rows = unwrap(
          await supabase
            .from("balls")
            .select("*")
            .eq("innings_id", inningsId)
            .order("over_number")
            .order("ball_number")
            .range(from, from + 999),
        )!;
        all.push(...rows);
        if (rows.length < 1000) return all;
      }
    },
  });
}

/** Both squads of a match, plus anyone who appears in its balls. */
export function matchPlayersQuery(teamIds: string[]) {
  return queryOptions({
    queryKey: ["matches", "players", teamIds],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("players")
          .select("id, full_name, team_id")
          .in("team_id", teamIds)
          .order("full_name"),
      )!,
    staleTime: 5 * 60_000,
  });
}

/** Saved Playing XIs of a match; a team without one can use its whole squad. */
export function matchSquadsQuery(matchId: string) {
  return queryOptions({
    queryKey: ["matches", "squads", matchId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("match_squads")
          .select("team_id, player_id")
          .eq("match_id", matchId)
          .eq("in_playing_xi", true),
      )!,
  });
}

export function playerNamesQuery(ids: string[]) {
  return queryOptions({
    queryKey: ["matches", "names", ids],
    queryFn: async () => {
      if (ids.length === 0) return {};
      const rows = unwrap(await supabase.from("players").select("id, full_name").in("id", ids))!;
      return Object.fromEntries(rows.map((p) => [p.id, p.full_name]));
    },
    staleTime: 5 * 60_000,
  });
}

export const allTeamsQuery = queryOptions({
  queryKey: ["matches", "teams"],
  queryFn: async () =>
    unwrap(
      await supabase
        .from("teams")
        .select("id, name, short_name, flag, is_tracked")
        .order("is_tracked", { ascending: false })
        .order("name"),
    )!,
  staleTime: 5 * 60_000,
});

export const allVenuesQuery = queryOptions({
  queryKey: ["matches", "venues"],
  queryFn: async () => unwrap(await supabase.from("venues").select("id, name").order("name"))!,
  staleTime: 5 * 60_000,
});

export async function createMatch(match: TablesInsert<"matches">) {
  unwrap(await supabase.from("matches").insert(match));
}

export async function deleteMatch(id: string) {
  unwrap(await supabase.from("matches").delete().eq("id", id));
}

export async function updateMatch(
  id: string,
  patch: {
    status?: Status;
    toss_winner_id?: string;
    toss_decision?: "bat" | "bowl";
    winner_team_id?: string | null;
    result_text?: string | null;
  },
) {
  unwrap(await supabase.from("matches").update(patch).eq("id", id));
}

export async function startInnings(row: TablesInsert<"innings">) {
  unwrap(await supabase.from("innings").insert(row));
}

export async function setInningsComplete(id: string, is_complete: boolean) {
  unwrap(await supabase.from("innings").update({ is_complete }).eq("id", id));
}

export async function addBall(ball: TablesInsert<"balls">) {
  unwrap(await supabase.from("balls").insert(ball));
}

export async function deleteBall(id: string) {
  unwrap(await supabase.from("balls").delete().eq("id", id));
}

export const tournamentListQuery = queryOptions({
  queryKey: ["tournaments"],
  queryFn: async () =>
    unwrap(
      await supabase
        .from("tournaments")
        .select("*, tournament_teams(team_id, teams(name, flag)), matches(*, innings(*))")
        .order("created_at", { ascending: false }),
    )!,
});

/** Creates the tournament, its teams and one fixture per pairing. */
export async function createTournament(input: {
  name: string;
  format: "t20" | "odi";
  start: string;
  teamIds: string[];
  pairs: [string, string][];
}) {
  const last = new Date(input.start);
  last.setUTCDate(last.getUTCDate() + (input.pairs.length - 1) * 2);
  const created = unwrap(
    await supabase
      .from("tournaments")
      .insert({
        name: input.name,
        format: input.format,
        start_date: input.start,
        end_date: last.toISOString().slice(0, 10),
      })
      .select("id")
      .single(),
  )!;
  try {
    unwrap(
      await supabase
        .from("tournament_teams")
        .insert(input.teamIds.map((team_id) => ({ tournament_id: created.id, team_id }))),
    );
    unwrap(
      await supabase.from("matches").insert(
        input.pairs.map(([home_team_id, away_team_id], i) => {
          const day = new Date(`${input.start}T12:00:00Z`);
          day.setUTCDate(day.getUTCDate() + i * 2);
          return {
            tournament_id: created.id,
            home_team_id,
            away_team_id,
            format: input.format,
            overs: OVERS[input.format],
            scheduled_at: day.toISOString(),
          };
        }),
      ),
    );
  } catch (error) {
    // Do not leave a half-made tournament behind.
    await supabase.from("tournaments").delete().eq("id", created.id);
    throw error;
  }
  return created.id;
}

export async function deleteTournament(id: string) {
  unwrap(await supabase.from("matches").delete().eq("tournament_id", id));
  unwrap(await supabase.from("tournaments").delete().eq("id", id));
}
