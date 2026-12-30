/** Turns one Cricsheet JSON match into rows for the database. Pure: no files, no network. */

export const TRACKED_TEAMS = ["India", "Australia", "England", "Pakistan", "New Zealand"];

const FORMATS = { T20: "t20", ODI: "odi", Test: "test" } as const;
const BOWLER_WICKETS = ["bowled", "caught", "caught and bowled", "lbw", "stumped", "hit wicket"];
const NOT_OUT = ["retired hurt", "retired not out"];

interface Delivery {
  batter: string;
  bowler: string;
  non_striker: string;
  runs: { batter: number; extras: number; total: number; non_boundary?: boolean };
  extras?: { wides?: number; noballs?: number; byes?: number; legbyes?: number; penalty?: number };
  wickets?: { kind: string; player_out: string; fielders?: { name?: string }[] }[];
}

export interface CricsheetMatch {
  info: {
    dates: string[];
    gender: string;
    team_type: string;
    match_type: string;
    overs?: number;
    teams: string[];
    venue?: string;
    city?: string;
    toss?: { winner: string; decision: string };
    outcome?: {
      winner?: string;
      result?: string;
      method?: string;
      eliminator?: string;
      bowl_out?: string;
      by?: { runs?: number; wickets?: number; innings?: number };
    };
    players: Record<string, string[]>;
    registry: { people: Record<string, string> };
  };
  innings?: {
    team: string;
    super_over?: boolean;
    declared?: boolean;
    penalty_runs?: { pre?: number; post?: number };
    overs?: { over: number; deliveries: Delivery[] }[];
  }[];
}

export interface StatRow {
  player: string;
  innings_number: number;
  batted: boolean;
  runs: number;
  balls_faced: number;
  fours: number;
  sixes: number;
  was_out: boolean;
  balls_bowled: number;
  runs_conceded: number;
  wickets: number;
  catches: number;
}

export type ParsedMatch = ReturnType<typeof parseMatch>;

export function isWanted(match: CricsheetMatch, since: string): boolean {
  const { info } = match;
  return (
    info.gender === "male" &&
    info.team_type === "international" &&
    info.match_type in FORMATS &&
    (info.dates[0] ?? "") >= since &&
    info.teams.some((t) => TRACKED_TEAMS.includes(t))
  );
}

function resultText(outcome: CricsheetMatch["info"]["outcome"]): string {
  if (!outcome) return "No result";
  const method = outcome.method ? ` (${outcome.method})` : "";
  if (outcome.winner) {
    const { runs, wickets, innings } = outcome.by ?? {};
    const margin = innings
      ? ` by an innings and ${runs ?? 0} runs`
      : runs !== undefined
        ? ` by ${runs} runs`
        : wickets !== undefined
          ? ` by ${wickets} wickets`
          : "";
    return `${outcome.winner} won${margin}${method}`;
  }
  const tieWinner = outcome.eliminator ?? outcome.bowl_out;
  if (tieWinner) return `Tied (${tieWinner} won the eliminator)`;
  const label = { draw: "Match drawn", tie: "Match tied", "no result": "No result" }[
    outcome.result ?? ""
  ];
  return `${label ?? "No result"}${method}`;
}

export function parseMatch(externalId: string, match: CricsheetMatch) {
  const { info } = match;
  const [home, away] = info.teams as [string, string];
  const id = (name: string | undefined) => (name ? info.registry.people[name] : undefined);

  const players = info.teams.flatMap((team) =>
    (info.players[team] ?? []).flatMap((name) => {
      const key = id(name);
      return key ? [{ cricsheet_id: key, full_name: name, team }] : [];
    }),
  );
  const squad = new Set(players.map((p) => p.cricsheet_id));

  const stats = new Map<string, StatRow>();
  const row = (name: string | undefined, innings_number: number): StatRow | undefined => {
    const player = id(name);
    // Substitute fielders are not in the playing lists, so they are skipped.
    if (!player || !squad.has(player)) return undefined;
    const key = `${player}:${innings_number}`;
    let r = stats.get(key);
    if (!r) {
      r = {
        player,
        innings_number,
        batted: false,
        runs: 0,
        balls_faced: 0,
        fours: 0,
        sixes: 0,
        was_out: false,
        balls_bowled: 0,
        runs_conceded: 0,
        wickets: 0,
        catches: 0,
      };
      stats.set(key, r);
    }
    return r;
  };

  // Super overs are left out of the innings and of player statistics.
  const played = (match.innings ?? []).filter((i) => !i.super_over);

  const innings = played.map((inn, index) => {
    const number = index + 1;
    for (const p of players) row(p.full_name, number);
    let runs = (inn.penalty_runs?.pre ?? 0) + (inn.penalty_runs?.post ?? 0);
    let extras = runs;
    let wickets = 0;
    let legal = 0;

    const balls = (inn.overs ?? []).flatMap((over) =>
      over.deliveries.map((d, i) => {
        const e = d.extras ?? {};
        const wides = e.wides ?? 0;
        const noballs = e.noballs ?? 0;
        runs += d.runs.total;
        extras += d.runs.extras;
        if (!wides && !noballs) legal += 1;

        const striker = row(d.batter, number);
        if (striker) {
          striker.batted = true;
          striker.runs += d.runs.batter;
          if (!wides) striker.balls_faced += 1;
          if (!d.runs.non_boundary && d.runs.batter === 4) striker.fours += 1;
          if (!d.runs.non_boundary && d.runs.batter === 6) striker.sixes += 1;
        }
        const partner = row(d.non_striker, number);
        if (partner) partner.batted = true;
        const bowler = row(d.bowler, number);
        if (bowler) {
          if (!wides && !noballs) bowler.balls_bowled += 1;
          bowler.runs_conceded += d.runs.batter + wides + noballs;
        }

        for (const w of d.wickets ?? []) {
          if (NOT_OUT.includes(w.kind)) continue;
          wickets += 1;
          const out = row(w.player_out, number);
          if (out) {
            out.batted = true;
            out.was_out = true;
          }
          if (bowler && BOWLER_WICKETS.includes(w.kind)) bowler.wickets += 1;
          const catchers =
            w.kind === "caught and bowled"
              ? [d.bowler]
              : w.kind === "caught"
                ? (w.fielders ?? []).map((f) => f.name)
                : [];
          for (const name of catchers) {
            const fielder = row(name, number);
            if (fielder) fielder.catches += 1;
          }
        }

        const first = d.wickets?.find((w) => !NOT_OUT.includes(w.kind));
        const extra_type = wides
          ? "wide"
          : noballs
            ? "no-ball"
            : e.byes
              ? "bye"
              : e.legbyes
                ? "leg-bye"
                : e.penalty
                  ? "penalty"
                  : null;
        return {
          over_number: over.over,
          ball_number: i + 1,
          batter: id(d.batter) ?? null,
          non_striker: id(d.non_striker) ?? null,
          bowler: id(d.bowler) ?? null,
          fielder: id(first?.fielders?.[0]?.name) ?? null,
          runs_off_bat: d.runs.batter,
          extra_runs: d.runs.extras,
          extra_type,
          wides,
          noballs,
          byes: e.byes ?? 0,
          legbyes: e.legbyes ?? 0,
          penalty: e.penalty ?? 0,
          is_wicket: Boolean(first),
          wicket_type: first?.kind ?? null,
          dismissed: id(first?.player_out) ?? null,
        };
      }),
    );

    const bowling = inn.team === home ? away : home;
    return {
      number,
      batting: inn.team,
      bowling,
      runs,
      wickets: Math.min(wickets, 10),
      balls: legal,
      extras,
      balls_log: balls,
    };
  });

  if (innings.length === 0) for (const p of players) row(p.full_name, 0);

  return {
    external_id: externalId,
    format: FORMATS[info.match_type as keyof typeof FORMATS],
    date: info.dates[0]!,
    home,
    away,
    venue: info.venue ? { name: info.venue, city: info.city ?? null } : null,
    overs: info.overs ?? null,
    toss_winner: info.toss?.winner ?? null,
    toss_decision: info.toss ? (info.toss.decision === "bat" ? "bat" : "bowl") : null,
    winner: info.outcome?.winner ?? info.outcome?.eliminator ?? info.outcome?.bowl_out ?? null,
    result_text: resultText(info.outcome),
    players,
    innings,
    stats: [...stats.values()],
  };
}
