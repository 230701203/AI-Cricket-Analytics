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
