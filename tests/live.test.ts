import { describe, expect, it } from "vitest";
import { isStale, matchState } from "@/services/live";
import { toLiveMatches } from "../supabase/functions/live/matches";

const raw = (teams: string[], matchType = "t20") => ({
  id: teams.join(),
  name: "",
  teams,
  matchType,
});

describe("live matches", () => {
  it("keeps only senior men's internationals of the five teams", () => {
    const out = toLiveMatches([
      raw(["India", "Sri Lanka"]),
      raw(["India Women", "England Women"]),
      raw(["Mumbai Indians", "Chennai Super Kings"]),
      raw(["Australia A", "England Lions"]),
      raw(["Pakistan", "England"], "t10"),
    ]);
    expect(out.map((m) => m.id)).toEqual(["India,Sri Lanka"]);
  });

  it("never calls old scores live", () => {
    const now = Date.parse("2026-12-31T12:00:00Z");
    expect(isStale("2026-12-31T11:30:00Z", now)).toBe(false);
    expect(isStale("2026-12-31T10:00:00Z", now)).toBe(true);
    expect(matchState({ started: true, ended: false }, true)).toBe("Was in progress");
  });
});
