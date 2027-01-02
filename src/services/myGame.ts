/** Totals from a player's or team's own recorded matches. */
export interface GameMatch {
  result: string;
  runs: number | null;
  balls_faced: number | null;
  was_out: boolean;
  balls_bowled: number | null;
  runs_conceded: number | null;
  wickets: number | null;
  catches: number | null;
}

export function summarise(matches: GameMatch[]) {
  const total = (pick: (m: GameMatch) => number | null) =>
    matches.reduce((sum, m) => sum + (pick(m) ?? 0), 0);
  const runs = total((m) => m.runs);
  const outs = matches.filter((m) => m.was_out).length;
  // Rates use only the matches that recorded both halves of the figure.
  const faced = matches.filter((m) => m.runs !== null && m.balls_faced);
  const bowled = matches.filter((m) => m.runs_conceded !== null && m.balls_bowled);
  const rate = (top: number, bottom: number, per: number) =>
    bottom ? Math.round((top / bottom) * per * 10) / 10 : null;
  const decided = matches.filter((m) => m.result === "won" || m.result === "lost");

  return {
    matches: matches.length,
    runs,
    average: rate(runs, outs, 1),
    strikeRate: rate(
      faced.reduce((s, m) => s + m.runs!, 0),
      faced.reduce((s, m) => s + m.balls_faced!, 0),
      100,
    ),
    wickets: total((m) => m.wickets),
    economy: rate(
      bowled.reduce((s, m) => s + m.runs_conceded!, 0),
      bowled.reduce((s, m) => s + m.balls_bowled!, 0),
      6,
    ),
    catches: total((m) => m.catches),
    won: matches.filter((m) => m.result === "won").length,
    lost: matches.filter((m) => m.result === "lost").length,
    winRate: rate(decided.filter((m) => m.result === "won").length, decided.length, 100),
  };
}

/** "4.3" overs is 27 balls. Returns null if it is not a number of overs. */
export function oversToBalls(overs: string): number | null {
  const match = /^(\d{1,3})(?:\.([0-5]))?$/.exec(overs.trim());
  return match ? Number(match[1]) * 6 + Number(match[2] ?? 0) : null;
}
