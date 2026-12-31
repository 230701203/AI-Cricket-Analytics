/** Strengths and areas to work on, found by comparing a player with their peers. Pure functions. */

export interface FormFigures {
  player_id: string | null;
  innings: number | null;
  batting_avg: number | null;
  strike_rate: number | null;
  balls_bowled: number | null;
  economy: number | null;
  bowling_avg: number | null;
}

export interface PhaseFigures {
  phase: string | null;
  balls: number | null;
  strike_rate: number | null;
}

const average = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null);
  return known.length ? known.reduce((n, v) => n + v, 0) / known.length : null;
};

/** Averages over players with enough cricket to be a fair comparison. */
export function benchmarks(all: FormFigures[]) {
  const batters = all.filter((p) => (p.innings ?? 0) >= 10);
  const bowlers = all.filter((p) => (p.balls_bowled ?? 0) >= 240);
  return {
    battingAverage: average(batters.map((p) => p.batting_avg)),
    strikeRate: average(batters.map((p) => p.strike_rate)),
    economy: average(bowlers.map((p) => p.economy)),
    bowlingAverage: average(bowlers.map((p) => p.bowling_avg)),
  };
}

/** A figure counts when it is at least 10% better or worse than the benchmark. */
export function assess(
  player: FormFigures,
  peers: ReturnType<typeof benchmarks>,
  phases: PhaseFigures[],
) {
  const strengths: string[] = [];
  const improve: string[] = [];
  const compare = (
    label: string,
    value: number | null,
    peer: number | null,
    higherIsBetter: boolean,
  ) => {
    if (value === null || peer === null || peer === 0) return;
    const better = higherIsBetter ? value / peer : peer / value;
    const text = `${label} ${value.toFixed(1)} (peers ${peer.toFixed(1)})`;
    if (better >= 1.1) strengths.push(text);
    else if (better <= 0.9) improve.push(text);
  };

  // Too little cricket says nothing reliable.
  if ((player.innings ?? 0) >= 5) {
    compare("Batting average", player.batting_avg, peers.battingAverage, true);
    compare("Strike rate", player.strike_rate, peers.strikeRate, true);
  }
  if ((player.balls_bowled ?? 0) >= 120) {
    compare("Economy", player.economy, peers.economy, false);
    compare("Bowling average", player.bowling_avg, peers.bowlingAverage, false);
  }
  for (const p of phases) {
    if ((p.balls ?? 0) >= 60)
      compare(`Strike rate in the ${p.phase} overs`, p.strike_rate, player.strike_rate, true);
  }
  return { strengths, improve };
}
