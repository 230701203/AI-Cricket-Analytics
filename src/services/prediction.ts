/**
 * Win estimate from recent results. It is a simple, explainable model, not a forecast
 * that has been validated against outcomes.
 */
export interface Record_ {
  won: number;
  lost: number;
  other: number;
}

export interface ResultRow {
  winner_team_id: string | null;
  innings: { number: number; batting_team_id: string; runs: number }[];
}

export function record(matches: ResultRow[], teamId: string): Record_ {
  const won = matches.filter((m) => m.winner_team_id === teamId).length;
  const other = matches.filter((m) => !m.winner_team_id).length;
  return { won, lost: matches.length - won - other, other };
}

// Win share pulled towards 50% when there are few decided matches.
const share = (r: Record_) => (r.won + 2) / (r.won + r.lost + 4);

export function winEstimate(input: {
  formA: Record_;
  formB: Record_;
  headToHeadA: Record_;
  venueA: Record_;
  venueB: Record_;
}) {
  const factors = [
    { label: "Recent form", value: 2.0 * (share(input.formA) - share(input.formB)) },
    { label: "Head to head", value: 1.5 * (share(input.headToHeadA) - 0.5) },
    { label: "Record at this ground", value: 1.0 * (share(input.venueA) - share(input.venueB)) },
  ];
  const score = factors.reduce((n, f) => n + f.value, 0);
  const probability = 1 / (1 + Math.exp(-score * 1.6));
  return { percentA: Math.round(Math.min(0.9, Math.max(0.1, probability)) * 100), factors };
}

/** First-innings scoring and who tends to win at a ground. */
export function venueRecord(matches: ResultRow[]) {
  const firsts = matches.flatMap((m) => {
    const first = m.innings.find((i) => i.number === 1);
    return first ? [{ first, winner: m.winner_team_id }] : [];
  });
  return {
    matches: firsts.length,
    averageFirstInnings: firsts.length
      ? Math.round(firsts.reduce((n, f) => n + f.first.runs, 0) / firsts.length)
      : null,
    battingFirstWins: firsts.filter((f) => f.winner === f.first.batting_team_id).length,
    chasingWins: firsts.filter((f) => f.winner && f.winner !== f.first.batting_team_id).length,
  };
}
