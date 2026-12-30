/** Pure cricket helpers: no network, no UI. */
import { type Player, type Team } from "@/models/cricket";

export * from "@/models/cricket";

export function statsFor(player: Player, span: "last_3y" | "career" = "last_3y") {
  return player.player_stats?.find((s) => s.span === span);
}

export function age(dob: string | null): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  return Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000));
}

export function oversFromBalls(balls: number): string {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

export function ballsToOvers(balls: number): number {
  return balls / 6;
}

export function phaseOfOver(over: number): "powerplay" | "middle" | "death" {
  if (over < 6) return "powerplay";
  if (over < 16) return "middle";
  return "death";
}

export function fmt(n: number | null | undefined, digits = 2): string {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "-";
  return Number(n).toFixed(digits);
}

/** Round-robin fixture generator (circle method). Returns rounds of pairings. */
export function roundRobin(teamIds: string[]): Array<Array<[string, string]>> {
  const ids = [...teamIds];
  if (ids.length % 2 === 1) ids.push("BYE");
  const n = ids.length;
  const rounds: Array<Array<[string, string]>> = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: Array<[string, string]> = [];
    for (let i = 0; i < n / 2; i++) {
      const a = ids[i] as string;
      const b = ids[n - 1 - i] as string;
      if (a !== "BYE" && b !== "BYE") pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    ids.splice(1, 0, ids.pop() as string);
  }
  return rounds;
}

const ICC_OFFICIAL_ORDER: Record<string, number> = {
  IND: 1,
  ENG: 2,
  AUS: 3,
  NZ: 4,
  SA: 5,
  WI: 6,
  PAK: 7,
  SL: 8,
  BAN: 9,
  AFG: 10,
};

/** Returns the real-time ranking index of a team based on current ratings (e.g. 1 for No. 1) */
export function getTeamRankNumber(team: Team, allTeams: Team[]): number {
  if (!team) return 1;
  const sorted = [...allTeams].sort((a, b) => {
    const diff = (b.t20i_rating || 0) - (a.t20i_rating || 0);
    if (diff !== 0) return diff;
    const orderA = ICC_OFFICIAL_ORDER[a.short_name] ?? 99;
    const orderB = ICC_OFFICIAL_ORDER[b.short_name] ?? 99;
    return orderA - orderB;
  });
  const idx = sorted.findIndex((t) => t.id === team.id || t.short_name === team.short_name);
  return idx !== -1 ? idx + 1 : (ICC_OFFICIAL_ORDER[team.short_name] ?? 1);
}

/** Formats the team rank as "No. 1", "No. 2", etc. */
export function getTeamRank(team: Team, allTeams: Team[]): string {
  const rank = getTeamRankNumber(team, allTeams);
  return `No. ${rank}`;
}
