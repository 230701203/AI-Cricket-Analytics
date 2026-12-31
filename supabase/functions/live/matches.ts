export const TEAMS = ["India", "Australia", "England", "Pakistan", "New Zealand"];
const FORMATS = ["test", "odi", "t20"];

export type LiveMatch = {
  id: string;
  name: string;
  format: string;
  status: string;
  venue: string;
  startsAt: string | null;
  started: boolean;
  ended: boolean;
  scores: { inning: string; runs: number; wickets: number; overs: number }[];
};

type Raw = {
  id: string;
  name: string;
  matchType?: string;
  status?: string;
  venue?: string;
  dateTimeGMT?: string;
  teams?: string[];
  matchStarted?: boolean;
  matchEnded?: boolean;
  score?: { r: number; w: number; o: number; inning: string }[];
};

/** Keeps senior men's internationals of the five teams; exact names drop women, A and U19 sides. */
export function toLiveMatches(raw: Raw[]): LiveMatch[] {
  return raw
    .filter((m) => FORMATS.includes(m.matchType ?? "") && m.teams?.some((t) => TEAMS.includes(t)))
    .map((m) => ({
      id: m.id,
      name: m.name,
      format: m.matchType!,
      status: m.status ?? "",
      venue: m.venue ?? "",
      // The provider sends GMT without a zone marker.
      startsAt: m.dateTimeGMT ? `${m.dateTimeGMT.replace(/Z$/, "")}Z` : null,
      started: Boolean(m.matchStarted),
      ended: Boolean(m.matchEnded),
      scores: (m.score ?? []).map((s) => ({
        inning: s.inning,
        runs: s.r,
        wickets: s.w,
        overs: s.o,
      })),
    }));
}
