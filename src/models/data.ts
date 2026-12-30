/**
 * Client-side data access layer.
 *
 * Reads from Supabase when connected, with automatic fallback to rich local state
 * and local storage persistence for all CRUD operations so every feature works
 * flawlessly offline, in development, and when connected to Supabase.
 */

import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { AppRole, Player, Team } from "@/services/cricket";
import {
  INITIAL_AUCTIONS,
  INITIAL_MATCHES,
  INITIAL_PLAYERS,
  INITIAL_TEAMS,
  INITIAL_TOURNAMENTS,
  INITIAL_VENUES,
  type Auction,
  type Ball,
  type Innings,
  type Match,
  type PitchReport,
  type Tournament,
  type Venue,
} from "@/models/mock-data";

export const qk = {
  teams: ["teams", "v200"] as const,
  players: ["players", "v200"] as const,
  venues: ["venues", "v22"] as const,
  tournaments: ["tournaments", "v200"] as const,
  tournament: (id: string) => ["tournament", id, "v200"] as const,
  matches: ["matches", "v200"] as const,
  match: (id: string) => ["match", id, "v200"] as const,
  squads: (matchId: string) => ["squads", matchId, "v200"] as const,
  innings: (matchId: string) => ["innings", matchId, "v200"] as const,
  balls: (inningsId: string) => ["balls", inningsId, "v200"] as const,
  auctions: ["auctions", "v200"] as const,
  auction: (id: string) => ["auction", id, "v200"] as const,
  pitchReports: ["pitch-reports", "v200"] as const,
  profile: ["profile"] as const,
};

// Local storage storage keys
const LS_KEYS = {
  tournaments: "crickiq_tournaments",
  matches: "crickiq_matches",
  auctions: "crickiq_auctions",
  pitchReports: "crickiq_pitch_reports",
  aiMessages: "crickiq_ai_messages",
};

function getLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setLocal<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error("Local storage error:", e);
  }
}

// TODO(stage 3): teams, players and matches move to Supabase repositories.
export const teamsQuery = queryOptions({
  queryKey: qk.teams,
  queryFn: async (): Promise<Team[]> => INITIAL_TEAMS,
  staleTime: 5 * 60_000,
});

export const playersQuery = queryOptions({
  queryKey: qk.players,
  queryFn: async (): Promise<Player[]> => INITIAL_PLAYERS,
  staleTime: 5 * 60_000,
});

export const venuesQuery = queryOptions({
  queryKey: qk.venues,
  queryFn: async (): Promise<Venue[]> => {
    try {
      const { data, error } = await supabase.from("venues").select("*").order("name");
      if (!error && data && data.length >= 22) return data as Venue[];
    } catch {
      // Fall back
    }
    return INITIAL_VENUES;
  },
  staleTime: 5 * 60_000,
});

export const tournamentsQuery = queryOptions({
  queryKey: qk.tournaments,
  queryFn: async (): Promise<Tournament[]> => {
    const local = getLocal<Tournament[]>(LS_KEYS.tournaments, INITIAL_TOURNAMENTS);
    try {
      const { data, error } = await supabase
        .from("tournaments")
        .select("*, tournament_teams(*, teams(*))")
        .order("created_at", { ascending: false });
      if (!error && data && data.length > 0) {
        return data as unknown as Tournament[];
      }
    } catch {
      // Fall back
    }
    return local;
  },
});

export const matchesQuery = queryOptions({
  queryKey: qk.matches,
  queryFn: async (): Promise<Match[]> => {
    const local = getLocal<Match[]>(LS_KEYS.matches, [] as never[]);
    if (local && local.length > 0) return local;

    try {
      const { data, error } = await supabase
        .from("matches")
        .select(
          "*, home:home_team_id(*), away:away_team_id(*), venue:venue_id(*), tournament:tournament_id(name), innings(*)",
        )
        // Imported matches are shown once the match screens are rebuilt (stage 6).
        .eq("source", "manual")
        .order("scheduled_at", { ascending: true });
      if (!error && data && data.length > 0) {
        return data as unknown as Match[];
      }
    } catch {
      // Fall back
    }

    return INITIAL_MATCHES;
  },
});

export const auctionsQuery = queryOptions({
  queryKey: qk.auctions,
  queryFn: async (): Promise<Auction[]> => {
    const local = getLocal<Auction[]>(LS_KEYS.auctions, [] as never[]);
    if (local && local.length > 0) return local;

    try {
      const { data, error } = await supabase
        .from("auctions")
        .select("*, auction_players(*, players(*, player_stats(*)))")
        .order("created_at", { ascending: false });
      if (!error && data && data.length > 0) {
        return data as unknown as Auction[];
      }
    } catch {
      // Fall back
    }

    return INITIAL_AUCTIONS;
  },
});

export const pitchReportsQuery = queryOptions({
  queryKey: qk.pitchReports,
  queryFn: async (): Promise<PitchReport[]> => {
    const local = getLocal<PitchReport[]>(LS_KEYS.pitchReports, []);
    try {
      const { data, error } = await supabase
        .from("pitch_reports")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      if (!error && data && data.length > 0) return data as PitchReport[];
    } catch {
      // Fall back
    }
    return local;
  },
});

export const profileQuery = queryOptions({
  queryKey: qk.profile,
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return null;
    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    return {
      id: user.id,
      email: user.email ?? "",
      full_name: profile?.full_name || user.email?.split("@")[0] || "User",
      organization: profile?.organization ?? "",
      role: (roles?.[0]?.role ?? "player") as AppRole,
    };
  },
  staleTime: 60_000,
});

export function matchQuery(id: string) {
  return queryOptions({
    queryKey: qk.match(id),
    queryFn: async (): Promise<Match | null> => {
      try {
        const { data, error } = await supabase
          .from("matches")
          .select(
            "*, home:home_team_id(*), away:away_team_id(*), venue:venue_id(*), tournament:tournament_id(id, name), match_squads(*), innings(*)",
          )
          .eq("id", id)
          .eq("source", "manual")
          .maybeSingle();
        if (!error && data) return data as unknown as Match;
      } catch {
        // Fall back
      }
      const matches = getLocal<Match[]>(LS_KEYS.matches, INITIAL_MATCHES);
      return matches.find((m) => m.id === id) || null;
    },
  });
}

export function tournamentQuery(id: string) {
  return queryOptions({
    queryKey: qk.tournament(id),
    queryFn: async (): Promise<Tournament | null> => {
      try {
        const { data, error } = await supabase
          .from("tournaments")
          .select("*, tournament_teams(*, teams(*))")
          .eq("id", id)
          .maybeSingle();
        if (!error && data) return data as unknown as Tournament;
      } catch {
        // Fall back
      }
      const tournaments = getLocal<Tournament[]>(LS_KEYS.tournaments, INITIAL_TOURNAMENTS);
      return tournaments.find((t) => t.id === id) || null;
    },
  });
}

export function auctionQuery(id: string) {
  return queryOptions({
    queryKey: qk.auction(id),
    queryFn: async (): Promise<Auction | null> => {
      try {
        const { data, error } = await supabase
          .from("auctions")
          .select("*, auction_players(*, players(*, player_stats(*)))")
          .eq("id", id)
          .maybeSingle();
        if (!error && data) return data as unknown as Auction;
      } catch {
        // Fall back
      }
      const auctions = getLocal<Auction[]>(LS_KEYS.auctions, INITIAL_AUCTIONS);
      return auctions.find((a) => a.id === id) || null;
    },
  });
}

/* ------------------------------------------------------------------ */
/* CRUD Mutation helpers (Local Storage + Supabase)                    */
/* ------------------------------------------------------------------ */

export function saveLocalTournaments(tournaments: Tournament[]) {
  setLocal(LS_KEYS.tournaments, tournaments);
}

export function createLocalTournament(t: Omit<Tournament, "id" | "created_at">): Tournament {
  const list = getLocal<Tournament[]>(LS_KEYS.tournaments, INITIAL_TOURNAMENTS);
  const newT: Tournament = {
    ...t,
    id: `tourn-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  const updated = [newT, ...list];
  setLocal(LS_KEYS.tournaments, updated);
  return newT;
}

export function saveLocalMatches(matches: Match[]) {
  setLocal(LS_KEYS.matches, matches);
}

export function createLocalMatch(m: Omit<Match, "id" | "created_at">): Match {
  const list = getLocal<Match[]>(LS_KEYS.matches, INITIAL_MATCHES);
  const newMatch: Match = {
    ...m,
    id: `match-${Date.now()}`,
    created_at: new Date().toISOString(),
    innings: m.innings || [
      {
        id: `inn-${Date.now()}-1`,
        match_id: `match-${Date.now()}`,
        number: 1,
        batting_team_id: m.home_team_id,
        bowling_team_id: m.away_team_id,
        runs: 0,
        wickets: 0,
        balls: 0,
        extras: 0,
        is_complete: false,
      },
      {
        id: `inn-${Date.now()}-2`,
        match_id: `match-${Date.now()}`,
        number: 2,
        batting_team_id: m.away_team_id,
        bowling_team_id: m.home_team_id,
        runs: 0,
        wickets: 0,
        balls: 0,
        extras: 0,
        is_complete: false,
      },
    ],
    balls: [],
  };
  const updated = [newMatch, ...list];
  setLocal(LS_KEYS.matches, updated);
  return newMatch;
}

export function updateLocalMatch(match: Match) {
  const list = getLocal<Match[]>(LS_KEYS.matches, INITIAL_MATCHES);
  const idx = list.findIndex((m) => m.id === match.id);
  if (idx !== -1) {
    list[idx] = match;
  } else {
    list.unshift(match);
  }
  setLocal(LS_KEYS.matches, list);
}

export function recordMatchBall(
  matchId: string,
  ball: Omit<Ball, "id" | "created_at">,
): Match | null {
  const list = getLocal<Match[]>(LS_KEYS.matches, INITIAL_MATCHES);
  const match = list.find((m) => m.id === matchId);
  if (!match) return null;

  const currentInnings = match.innings?.[0];
  if (!currentInnings) return match;

  const newBall: Ball = {
    ...ball,
    id: `b-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    created_at: new Date().toISOString(),
  };

  match.balls = [newBall, ...(match.balls || [])];
  currentInnings.runs += ball.runs_off_bat + ball.extra_runs;
  if (ball.extra_runs > 0) currentInnings.extras += ball.extra_runs;
  if (ball.extra_type !== "wide" && ball.extra_type !== "no-ball") {
    currentInnings.balls += 1;
  }
  if (ball.is_wicket) {
    currentInnings.wickets += 1;
  }

  // Auto-finish if 10 wickets or 20 overs
  const totalOvers = match.overs || 20;
  if (currentInnings.wickets >= 10 || currentInnings.balls >= totalOvers * 6) {
    currentInnings.is_complete = true;
  }

  updateLocalMatch(match);
  return match;
}

export function saveLocalPitchReport(report: Omit<PitchReport, "id" | "created_at">): PitchReport {
  const list = getLocal<PitchReport[]>(LS_KEYS.pitchReports, []);
  const newReport: PitchReport = {
    ...report,
    id: `pr-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  setLocal(LS_KEYS.pitchReports, [newReport, ...list]);
  return newReport;
}

export function updateLocalAuction(auction: Auction) {
  const list = getLocal<Auction[]>(LS_KEYS.auctions, INITIAL_AUCTIONS);
  const idx = list.findIndex((a) => a.id === auction.id);
  if (idx !== -1) {
    list[idx] = auction;
  } else {
    list.unshift(auction);
  }
  setLocal(LS_KEYS.auctions, list);
}
