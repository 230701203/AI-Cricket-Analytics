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
  reason: string;
}

// Typical strike rate and economy in each format, used as the baseline.
const PAR = {
  t20: { sr: 135, econ: 8.2 },
  odi: { sr: 90, econ: 5.6 },
  test: { sr: 55, econ: 3.3 },
};

function battingValue(f: Figures, format: Format) {
  if (!f.innings || !f.ballsFaced) return 0;
  const strike = (f.runs * 100) / f.ballsFaced / PAR[format].sr;
  // In limited overs, scoring speed matters as well as the runs themselves.
  const speed = format === "test" ? 1 : strike;
  // Small samples are scaled down.
  return (f.runs / f.innings) * speed * (f.innings / (f.innings + 3));
}

function bowlingValue(f: Figures, format: Format) {
  if (!f.ballsBowled || !f.matches) return 0;
  const economy = (f.runsConceded * 6) / f.ballsBowled;
  const overs = f.ballsBowled / f.matches / 6;
  const saved = (PAR[format].econ - economy) * Math.min(overs, 10);
  return Math.max(0, (f.wickets / f.matches) * 18 + saved) * (f.matches / (f.matches + 3));
}

const blend = (value: (f: Figures) => number, c: Candidate) =>
  0.6 * value(c.career) + 0.4 * value(c.recent);

/** Batting and bowling worth of a player, as used to rank selections and value auction lots. */
export function rate(c: Candidate, format: Format) {
  return {
    batting: blend((f) => battingValue(f, format), c),
    bowling: blend((f) => bowlingValue(f, format), c),
  };
}

function describe(c: Candidate): string {
  const parts: string[] = [];
  const r = c.recent;
  if (r.runs > 0)
    parts.push(
      `${r.runs} runs at strike rate ${r.ballsFaced ? Math.round((r.runs * 100) / r.ballsFaced) : 0}`,
    );
  if (r.ballsBowled > 0)
    parts.push(
      `${r.wickets} wickets at economy ${((r.runsConceded * 6) / r.ballsBowled).toFixed(1)}`,
    );
  return `Last ${r.matches} matches: ${parts.join(", ") || "no batting or bowling yet"}`;
}

/**
 * One wicketkeeper, at least five bowling options (three of them specialists where possible),
 * and the best batting for the remaining places. Locked players are always included.
 */
export function pickXI(candidates: Candidate[], format: Format, locked: string[] = []) {
  const pool: Pick[] = candidates.map((c) => ({
    ...c,
    ...rate(c, format),
    reason: describe(c),
  }));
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
  const bench = pool
    .filter((p) => !has(p))
    .sort((a, b) => b.batting + b.bowling - (a.batting + a.bowling));
  return { xi, bench, warnings };
}
