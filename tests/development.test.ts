import { describe, expect, it } from "vitest";
import { assess, benchmarks, type FormFigures } from "../src/services/development";

const figures = (patch: Partial<FormFigures>): FormFigures => ({
  player_id: "p",
  innings: 20,
  batting_avg: 30,
  strike_rate: 130,
  balls_bowled: 0,
  economy: null,
  bowling_avg: null,
  ...patch,
});

describe("assess", () => {
  const peers = benchmarks([figures({}), figures({})]);

  it("separates strengths from things to work on", () => {
    const result = assess(figures({ batting_avg: 45, strike_rate: 100 }), peers, [
      { phase: "death", balls: 100, strike_rate: 80 },
    ]);
    expect(result.strengths).toEqual(["Batting average 45.0 (peers 30.0)"]);
    expect(result.improve).toHaveLength(2);
  });

  it("says nothing on too little cricket", () => {
    expect(assess(figures({ innings: 2, batting_avg: 80 }), peers, [])).toEqual({
      strengths: [],
      improve: [],
    });
  });
});
