/** A report is a titled table; the same object drives the preview and the PDF. */
export interface Report {
  title: string;
  head: string[];
  rows: string[][];
}

const num = (v: number | null | undefined, digits = 0) => (v == null ? "-" : v.toFixed(digits));

export function playerReport(
  title: string,
  players: {
    full_name: string | null;
    matches?: number | null;
    runs: number | null;
    batting_avg: number | null;
    strike_rate?: number | null;
    wickets: number | null;
    economy: number | null;
  }[],
): Report {
  return {
    title,
    head: ["Player", "Mat", "Runs", "Avg", "SR", "Wkts", "Econ"],
    rows: players.map((p) => [
      p.full_name ?? "-",
      num(p.matches),
      num(p.runs),
      num(p.batting_avg, 1),
      num(p.strike_rate, 1),
      num(p.wickets),
      num(p.economy, 2),
    ]),
  };
}

export function resultsReport(
  title: string,
  matches: {
    scheduled_at: string;
    result_text: string | null;
    home: { name: string } | null;
    away: { name: string } | null;
  }[],
): Report {
  return {
    title,
    head: ["Date", "Match", "Result"],
    rows: matches.map((m) => [
      m.scheduled_at.slice(0, 10),
      `${m.home?.name ?? "?"} v ${m.away?.name ?? "?"}`,
      m.result_text || "-",
    ]),
  };
}

export function venueReport(
  title: string,
  venues: { name: string; matches: number; average: number }[],
): Report {
  return {
    title,
    head: ["Ground", "Matches", "Average first innings"],
    rows: venues.map((v) => [v.name, num(v.matches), num(v.average, 0)]),
  };
}

export function standingsReport(
  title: string,
  names: Record<string, string>,
  table: {
    teamId: string;
    played: number;
    won: number;
    lost: number;
    points: number;
    nrr: number;
  }[],
): Report {
  return {
    title,
    head: ["Team", "P", "W", "L", "Pts", "NRR"],
    rows: table.map((r) => [
      names[r.teamId] ?? "Team",
      num(r.played),
      num(r.won),
      num(r.lost),
      num(r.points),
      num(r.nrr, 3),
    ]),
  };
}
