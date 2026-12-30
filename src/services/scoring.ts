/** Cricket scoring rules. Pure functions: no network, no UI. */

export interface BallLike {
  over_number: number;
  ball_number: number;
  batter_id: string | null;
  non_striker_id: string | null;
  bowler_id: string | null;
  runs_off_bat: number;
  extra_runs: number;
  extra_type: string | null;
  wides: number;
  noballs: number;
  byes: number;
  legbyes: number;
  is_wicket: boolean;
  wicket_type: string | null;
  dismissed_player_id: string | null;
}

export type ExtraKind = "none" | "wide" | "no-ball" | "bye" | "leg-bye";
export const WICKET_KINDS = ["bowled", "caught", "lbw", "run out", "stumped", "hit wicket"];
const BOWLER_WICKETS = ["bowled", "caught", "caught and bowled", "lbw", "stumped", "hit wicket"];

const isLegal = (b: BallLike) => b.wides === 0 && b.noballs === 0;
export const sortBalls = <T extends BallLike>(balls: T[]) =>
  [...balls].sort((a, b) => a.over_number - b.over_number || a.ball_number - b.ball_number);

/**
 * The run and extra columns for one delivery. `runs` is what the scorer tapped:
 * runs off the bat, or for wides the runs taken in addition to the one-run penalty.
 */
export function delivery(extra: ExtraKind, runs: number) {
  const wides = extra === "wide" ? 1 + runs : 0;
  const noballs = extra === "no-ball" ? 1 : 0;
  const byes = extra === "bye" ? runs : 0;
  const legbyes = extra === "leg-bye" ? runs : 0;
  return {
    runs_off_bat: extra === "none" || extra === "no-ball" ? runs : 0,
    extra_runs: wides + noballs + byes + legbyes,
    extra_type: extra === "none" ? null : extra,
    wides,
    noballs,
    byes,
    legbyes,
  };
}

export function totals(balls: BallLike[]) {
  return {
    runs: balls.reduce((n, b) => n + b.runs_off_bat + b.extra_runs, 0),
    wickets: balls.filter((b) => b.is_wicket).length,
    balls: balls.filter(isLegal).length,
  };
}

/** Where the next ball goes, and who is at each end. A null end needs a new batter. */
export function creaseState(balls: BallLike[]) {
  const ordered = sortBalls(balls);
  const last = ordered.at(-1);
  if (!last) {
    return { over: 0, ball: 1, striker: null, nonStriker: null, bowler: null, lastBowler: null };
  }
  const inOver = ordered.filter((b) => b.over_number === last.over_number);
  const overDone = inOver.filter(isLegal).length >= 6;

  let striker = last.batter_id;
  let nonStriker = last.non_striker_id;
  // Ends change when the batters run an odd number, and again when the over ends.
  const ran = last.wides
    ? last.wides - 1
    : last.byes || last.legbyes || (last.runs_off_bat % 2 === 1 ? last.runs_off_bat : 0);
  if (ran % 2 === 1) [striker, nonStriker] = [nonStriker, striker];
  if (overDone) [striker, nonStriker] = [nonStriker, striker];
  if (last.is_wicket) {
    if (striker === last.dismissed_player_id) striker = null;
    if (nonStriker === last.dismissed_player_id) nonStriker = null;
  }
  return {
    over: overDone ? last.over_number + 1 : last.over_number,
    ball: overDone ? 1 : last.ball_number + 1,
    striker,
    nonStriker,
    bowler: overDone ? null : last.bowler_id,
    lastBowler: overDone ? last.bowler_id : null,
  };
}

export function scorecard(balls: BallLike[]) {
  const batting = new Map<
    string,
    { id: string; runs: number; balls: number; fours: number; sixes: number; out: string | null }
  >();
  const bowling = new Map<string, { id: string; balls: number; runs: number; wickets: number }>();
  const batter = (id: string) => {
    let row = batting.get(id);
    if (!row) batting.set(id, (row = { id, runs: 0, balls: 0, fours: 0, sixes: 0, out: null }));
    return row;
  };
  for (const b of sortBalls(balls)) {
    if (b.batter_id) {
      const row = batter(b.batter_id);
      row.runs += b.runs_off_bat;
      if (!b.wides) row.balls += 1;
      if (b.runs_off_bat === 4) row.fours += 1;
      if (b.runs_off_bat === 6) row.sixes += 1;
    }
    if (b.non_striker_id) batter(b.non_striker_id);
    if (b.is_wicket && b.dismissed_player_id)
      batter(b.dismissed_player_id).out = b.wicket_type ?? "out";
    if (b.bowler_id) {
      let row = bowling.get(b.bowler_id);
      if (!row)
        bowling.set(b.bowler_id, (row = { id: b.bowler_id, balls: 0, runs: 0, wickets: 0 }));
      if (isLegal(b)) row.balls += 1;
      row.runs += b.runs_off_bat + b.wides + b.noballs;
      if (b.is_wicket && BOWLER_WICKETS.includes(b.wicket_type ?? "")) row.wickets += 1;
    }
  }
  return { batting: [...batting.values()], bowling: [...bowling.values()] };
}

export interface InningsLike {
  number: number;
  batting_team_id: string;
  runs: number;
  wickets: number;
  balls: number;
  is_complete: boolean;
}

/** Runs the side batting in this innings needs to win, or null if it is not a final chase. */
export function target(
  innings: InningsLike[],
  current: InningsLike,
  format: string,
): number | null {
  const finalNumber = format === "test" ? 4 : 2;
  if (current.number !== finalNumber) return null;
  const sum = (mine: boolean) =>
    innings
      .filter((i) => i.number < current.number)
      .filter((i) => (i.batting_team_id === current.batting_team_id) === mine)
      .reduce((n, i) => n + i.runs, 0);
  return sum(false) - sum(true) + 1;
}

export function inningsOver(
  innings: InningsLike,
  overs: number | null,
  chase: number | null,
): boolean {
  if (innings.wickets >= 10) return true;
  if (overs !== null && innings.balls >= overs * 6) return true;
  return chase !== null && innings.runs >= chase;
}

/** Result of a finished match, worked out from the innings totals. */
export function matchResult(
  innings: InningsLike[],
  format: string,
  names: Record<string, string>,
): { winnerId: string | null; text: string } {
  const ordered = [...innings].sort((a, b) => a.number - b.number);
  const [first, second] = ordered;
  if (!first || !second) return { winnerId: null, text: "No result" };
  const total = (id: string) =>
    ordered.filter((i) => i.batting_team_id === id).reduce((n, i) => n + i.runs, 0);
  const a = first.batting_team_id;
  const b = second.batting_team_id;
  const last = ordered.at(-1)!;
  const diff = total(a) - total(b);
  const chasing = last.batting_team_id;
  const behind = chasing === a ? b : a;
  const chaseWon = total(chasing) > total(behind);

  if (format === "test") {
    const battedOut = last.number === 4 && last.wickets >= 10;
    if (!chaseWon && !battedOut) return { winnerId: null, text: "Match drawn" };
  }
  if (diff === 0) return { winnerId: null, text: "Match tied" };
  const winnerId = diff > 0 ? a : b;
  const margin =
    winnerId === chasing && last.number > 1
      ? `${10 - last.wickets} wickets`
      : `${Math.abs(diff)} runs`;
  return { winnerId, text: `${names[winnerId] ?? "Winner"} won by ${margin}` };
}

export interface FixtureLike {
  home_team_id: string;
  away_team_id: string;
  status: string;
  winner_team_id: string | null;
  overs: number | null;
  innings: InningsLike[];
}

/** League table: two points for a win, one for a tie or no result, then net run rate. */
export function standings(teamIds: string[], matches: FixtureLike[]) {
  const rows = teamIds.map((teamId) => {
    let played = 0;
    let won = 0;
    let lost = 0;
    let points = 0;
    const scored = { runs: 0, balls: 0 };
    const conceded = { runs: 0, balls: 0 };
    for (const m of matches) {
      if (m.status !== "completed") continue;
      if (m.home_team_id !== teamId && m.away_team_id !== teamId) continue;
      played += 1;
      if (m.winner_team_id === teamId) {
        won += 1;
        points += 2;
      } else if (m.winner_team_id) lost += 1;
      else points += 1;
      for (const inn of m.innings) {
        const side = inn.batting_team_id === teamId ? scored : conceded;
        side.runs += inn.runs;
        // A side bowled out is charged its full overs.
        side.balls += inn.wickets >= 10 && m.overs ? m.overs * 6 : inn.balls;
      }
    }
    const rate = (s: { runs: number; balls: number }) => (s.balls ? (s.runs * 6) / s.balls : 0);
    return { teamId, played, won, lost, points, nrr: rate(scored) - rate(conceded) };
  });
  return rows.sort((a, b) => b.points - a.points || b.nrr - a.nrr);
}
