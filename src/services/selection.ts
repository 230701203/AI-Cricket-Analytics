/** Picks a Playing XI from match statistics. Pure functions, so the choice can be explained. */

export type Role = "batter" | "bowler" | "all-rounder" | "wicketkeeper";
export type Format = "t20" | "odi" | "test";

export interface Figures {
  matches: number;
  innings: number;
  runs: number;
  ballsFaced: number;
  ballsBowled: number;
  runsConceded: number;
  wickets: number;
}

export interface Candidate {
  id: string;
  name: string;
  role: Role | null;
  /** Last three years in the chosen format. */
  career: Figures;
  /** Last ten matches in the chosen format. */
  recent: Figures;
}

export interface Pick extends Candidate {
  batting: number;
  bowling: number;
  /** Out of 100, compared with the rest of the squad. */
  rating: number;
  battingRating: number;
  bowlingRating: number;
  form: "In form" | "Below usual" | null;
  /** How the player has done against the chosen opponent or at the chosen ground. */
  contextLines: string[];
  recentLine: string;
  careerLine: string;
}

// Typical strike rate and economy in each format, used as the baseline.
const PAR = {
  t20: { sr: 135, econ: 8.2 },
  odi: { sr: 90, econ: 5.6 },
  test: { sr: 55, econ: 3.3 },
};

/** One player's figures in one innings of one match. */
export interface MatchLine {
  player_id: string;
  match_id: string;
  batted: boolean;
  runs: number;
  balls_faced: number;
  balls_bowled: number;
  runs_conceded: number;
  wickets: number;
}

/** Matches against one opponent, or at one ground. */
export interface Context {
  /** For example "v England". */
  label: string;
  figures: Record<string, Figures>;
}

export function totalsByPlayer(rows: MatchLine[]): Record<string, Figures> {
  const matches: Record<string, Set<string>> = {};
  const totals: Record<string, Figures> = {};
  for (const r of rows) {
    const t = (totals[r.player_id] ??= {
      matches: 0,
      innings: 0,
      runs: 0,
      ballsFaced: 0,
      ballsBowled: 0,
      runsConceded: 0,
      wickets: 0,
    });
    (matches[r.player_id] ??= new Set()).add(r.match_id);
    t.matches = matches[r.player_id]!.size;
    t.innings += r.batted ? 1 : 0;
    t.runs += r.runs;
    t.ballsFaced += r.balls_faced;
    t.ballsBowled += r.balls_bowled;
    t.runsConceded += r.runs_conceded;
    t.wickets += r.wickets;
  }
  return totals;
}

// Opponent and ground samples are small, so they move a player's value only part of the way.
const contextWeight = (matches: number) => 0.4 * (matches / (matches + 4));

function battingValue(f: Figures, format: Format, shrink = true) {
  if (!f.innings || !f.ballsFaced) return 0;
  const strike = (f.runs * 100) / f.ballsFaced / PAR[format].sr;
  // In limited overs, scoring speed matters as well as the runs themselves.
  const speed = format === "test" ? 1 : strike;
  // Small samples are scaled down.
  return (f.runs / f.innings) * speed * (shrink ? f.innings / (f.innings + 3) : 1);
}

function bowlingValue(f: Figures, format: Format, shrink = true) {
  if (!f.ballsBowled || !f.matches) return 0;
  const economy = (f.runsConceded * 6) / f.ballsBowled;
  const overs = f.ballsBowled / f.matches / 6;
  const saved = (PAR[format].econ - economy) * Math.min(overs, 10);
  const worth = Math.max(0, (f.wickets / f.matches) * 18 + saved);
  return worth * (shrink ? f.matches / (f.matches + 3) : 1);
}

const blend = (value: (f: Figures) => number, c: Candidate, recentWeight: number) =>
  (1 - recentWeight) * value(c.career) + recentWeight * value(c.recent);

/** Batting and bowling worth of a player, as used to rank selections and value auction lots. */
export function rate(c: Candidate, format: Format, recentWeight = 0.4) {
  return {
    batting: blend((f) => battingValue(f, format), c, recentWeight),
    bowling: blend((f) => bowlingValue(f, format), c, recentWeight),
  };
}

function line(f: Figures): string {
  const parts: string[] = [];
  if (f.innings > 0)
    parts.push(
      `${f.runs} runs in ${f.innings} innings (strike rate ${f.ballsFaced ? Math.round((f.runs * 100) / f.ballsFaced) : 0})`,
    );
  if (f.ballsBowled > 0)
    parts.push(
      `${f.wickets} wickets (economy ${((f.runsConceded * 6) / f.ballsBowled).toFixed(1)})`,
    );
  return parts.join(", ") || "no batting or bowling yet";
}

/** Whether the last ten matches are clearly better or worse than the three-year record. */
function formOf(c: Candidate, format: Format): Pick["form"] {
  if (c.career.matches <= c.recent.matches) return null;
  const worth = (f: Figures) => battingValue(f, format) + bowlingValue(f, format);
  const usual = worth(c.career);
  if (!usual) return null;
  const change = worth(c.recent) / usual;
  return change >= 1.2 ? "In form" : change <= 0.8 ? "Below usual" : null;
}

/** Moves a player's value towards what they did in each context they have played in. */
function adjust(
  c: Candidate,
  value: { batting: number; bowling: number },
  format: Format,
  contexts: Context[],
) {
  let { batting, bowling } = value;
  for (const context of contexts) {
    const f = context.figures[c.id];
    if (!f) continue;
    const w = contextWeight(f.matches);
    // A skill not used there says nothing about the player, so it is left alone.
    if (f.innings) batting += w * (battingValue(f, format, false) - batting);
    if (f.ballsBowled) bowling += w * (bowlingValue(f, format, false) - bowling);
  }
  return { batting, bowling };
}

/** Every candidate with a performance rating, best first. */
export function rankPlayers(
  candidates: Candidate[],
  format: Format,
  recentWeight = 0.4,
  contexts: Context[] = [],
): Pick[] {
  const valued = candidates.map((c) => ({
    ...c,
    ...adjust(c, rate(c, format, recentWeight), format, contexts),
  }));
  const bestBat = Math.max(0, ...valued.map((p) => p.batting));
  const bestBowl = Math.max(0, ...valued.map((p) => p.bowling));
  return valued
    .map((p) => {
      const bat = bestBat ? (p.batting / bestBat) * 100 : 0;
      const bowl = bestBowl ? (p.bowling / bestBowl) * 100 : 0;
      return {
        ...p,
        battingRating: Math.round(bat),
        bowlingRating: Math.round(bowl),
        // The stronger skill counts in full, the other adds a quarter.
        rating: Math.min(100, Math.round(Math.max(bat, bowl) + 0.25 * Math.min(bat, bowl))),
        form: formOf(p, format),
        contextLines: contexts.map((x) => {
          const f = x.figures[p.id];
          return f
            ? `${x.label}, ${f.matches} ${f.matches === 1 ? "match" : "matches"}: ${line(f)}`
            : `${x.label}: not played`;
        }),
        recentLine: `Last ${p.recent.matches}: ${line(p.recent)}`,
        careerLine: `3 years, ${p.career.matches} matches: ${line(p.career)}`,
      };
    })
    .sort((a, b) => b.rating - a.rating);
}

/**
 * One wicketkeeper, at least five bowling options (three of them specialists where possible),
 * and the best batting for the remaining places. Locked players are always included.
 */
export function pickXI(
  candidates: Candidate[],
  format: Format,
  locked: string[] = [],
  { recentWeight = 0.4, excluded = [] as string[], contexts = [] as Context[] } = {},
) {
  // Rated before removals, so taking a player out does not change anyone else's score.
  const pool = rankPlayers(candidates, format, recentWeight, contexts).filter(
    (p) => !excluded.includes(p.id),
  );
  const xi: Pick[] = [];
  const has = (p: Pick) => xi.some((x) => x.id === p.id);
  const take = (filter: (p: Pick) => boolean, score: (p: Pick) => number, upTo: () => boolean) => {
    for (const p of [...pool].sort((a, b) => score(b) - score(a))) {
      if (xi.length >= 11 || upTo()) return;
      if (!has(p) && filter(p)) xi.push(p);
    }
  };
  const count = (...roles: Role[]) => xi.filter((p) => p.role && roles.includes(p.role)).length;

  xi.push(...pool.filter((p) => locked.includes(p.id)).slice(0, 11));
  take(
    (p) => p.role === "wicketkeeper",
    (p) => p.batting,
    () => count("wicketkeeper") >= 1,
  );
  take(
    (p) => p.role === "bowler",
    (p) => p.bowling,
    () => count("bowler") >= 3,
  );
  take(
    (p) => p.role === "bowler" || p.role === "all-rounder",
    (p) => p.bowling + 0.5 * p.batting,
    () => count("bowler", "all-rounder") >= 5,
  );
  take(
    (p) => p.role !== "bowler",
    (p) => p.batting + 0.4 * p.bowling,
    () => false,
  );
  take(
    () => true,
    (p) => p.batting + p.bowling,
    () => false,
  );

  const warnings: string[] = [];
  if (xi.length < 11) warnings.push(`Only ${xi.length} players are available.`);
  if (count("wicketkeeper") === 0) warnings.push("No wicketkeeper is available.");
  if (count("bowler", "all-rounder") < 5) warnings.push("Fewer than five bowling options.");

  const order: Record<string, number> = {
    batter: 0,
    wicketkeeper: 1,
    "all-rounder": 2,
    bowler: 3,
  };
  xi.sort((a, b) => (order[a.role ?? "batter"] ?? 0) - (order[b.role ?? "batter"] ?? 0));
  const bench = pool.filter((p) => !has(p));
  return { xi, bench, warnings };
}
