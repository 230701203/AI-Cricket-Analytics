import { describe, expect, it } from "vitest";
import { record, venueRecord, winEstimate } from "../src/services/prediction";

const none = { won: 0, lost: 0, other: 0 };
const match = (winner: string | null, runs: number) => ({
  winner_team_id: winner,
  innings: [{ number: 1, batting_team_id: "A", runs }],
});

describe("prediction", () => {
  it("is even with no information and favours the side in form", () => {
    const even = { formA: none, formB: none, headToHeadA: none, venueA: none, venueB: none };
    expect(winEstimate(even).percentA).toBe(50);
    const better = winEstimate({ ...even, formA: { won: 9, lost: 1, other: 0 } });
    expect(better.percentA).toBeGreaterThan(60);
    expect(better.percentA).toBeLessThanOrEqual(90);
  });

  it("summarises results and grounds", () => {
    const matches = [match("A", 180), match("B", 160), match(null, 100)];
    expect(record(matches, "A")).toEqual({ won: 1, lost: 1, other: 1 });
    expect(venueRecord(matches)).toEqual({
      matches: 3,
      averageFirstInnings: 147,
      battingFirstWins: 1,
      chasingWins: 1,
    });
  });
});
