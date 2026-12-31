import { describe, expect, it } from "vitest";
import { bidProblem, squadSummary, valuation } from "../src/services/auction";

const figures = {
  matches: 10,
  innings: 10,
  runs: 300,
  ballsFaced: 200,
  ballsBowled: 0,
  runsConceded: 0,
  wickets: 0,
};

describe("auction", () => {
  it("values a productive batter above the minimum", () => {
    const player = {
      id: "a",
      name: "A",
      role: "batter" as const,
      career: figures,
      recent: figures,
    };
    expect(valuation(player).value).toBeGreaterThan(5);
  });

  it("tracks spend and refuses bad bids", () => {
    const summary = squadSummary(
      [
        { sold_price: 4.5, is_bought: true, role: "bowler" },
        { sold_price: null, is_bought: false, role: "batter" },
      ],
      100,
    );
    expect(summary).toMatchObject({ count: 1, spent: 4.5, remaining: 95.5 });
    expect(bidProblem(0.5, 1, 95.5, 1)).toContain("base price");
    expect(bidProblem(96, 1, 95.5, 1)).toContain("left");
    expect(bidProblem(2, 1, 95.5, 25)).toContain("at most");
    expect(bidProblem(2, 1, 95.5, 1)).toBeNull();
  });
});
