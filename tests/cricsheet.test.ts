import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isWanted, parseMatch, type CricsheetMatch } from "../scripts/import-cricsheet/parse";

// Invented match, used only to test the parser.
const match = JSON.parse(
  readFileSync("supabase/tests/fixtures/900001.json", "utf8"),
) as CricsheetMatch;
const withInfo = (info: Partial<CricsheetMatch["info"]>) => ({
  ...match,
  info: { ...match.info, ...info },
});

describe("Cricsheet import", () => {
  it("keeps only recent men's internationals involving a tracked team", () => {
    expect(isWanted(match, "2023-12-30")).toBe(true);
    expect(isWanted(match, "2026-04-01")).toBe(false);
    expect(isWanted(withInfo({ team_type: "club" }), "2023-12-30")).toBe(false);
    expect(isWanted(withInfo({ gender: "female" }), "2023-12-30")).toBe(false);
    expect(isWanted(withInfo({ match_type: "IT20" }), "2023-12-30")).toBe(false);
    expect(isWanted(withInfo({ teams: ["Ireland", "Nepal"] }), "2023-12-30")).toBe(false);
  });

  it("builds innings totals and result text", () => {
    const parsed = parseMatch("900001", match);
    expect(parsed.innings.map((i) => [i.runs, i.wickets, i.balls])).toEqual([
      [14, 1, 3],
      [1, 1, 2],
    ]);
    expect(parsed.result_text).toBe("India won by 7 runs");
    expect(parsed.toss_decision).toBe("bowl");
  });
});
