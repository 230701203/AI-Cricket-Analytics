import { describe, expect, it } from "vitest";
import { oversToBalls, summarise, type GameMatch } from "@/services/myGame";

const match = (over: Partial<GameMatch>): GameMatch => ({
  result: "",
  runs: null,
  balls_faced: null,
  was_out: false,
  balls_bowled: null,
  runs_conceded: null,
  wickets: null,
  catches: null,
  ...over,
});

describe("my game figures", () => {
  it("works out averages and rates from what was recorded", () => {
    const s = summarise([
      match({ runs: 30, balls_faced: 20, was_out: true, result: "won" }),
      match({ runs: 50, result: "lost", balls_bowled: 12, runs_conceded: 14, wickets: 2 }),
    ]);
    expect(s).toMatchObject({ runs: 80, average: 80, strikeRate: 150, economy: 7, winRate: 50 });
  });

  it("shows nothing rather than zero when there is no figure", () => {
    expect(summarise([])).toMatchObject({ average: null, strikeRate: null, economy: null });
  });

  it("reads overs", () => {
    expect(oversToBalls("4.3")).toBe(27);
    expect(oversToBalls("4")).toBe(24);
    expect(oversToBalls("4.7")).toBeNull();
  });
});
