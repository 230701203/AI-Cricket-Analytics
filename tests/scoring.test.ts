import { describe, expect, it } from "vitest";
import {
  creaseState,
  delivery,
  inningsOver,
  matchResult,
  scorecard,
  standings,
  target,
  totals,
  type BallLike,
} from "../src/services/scoring";

const ball = (n: number, over = 0, patch: Partial<BallLike> = {}): BallLike => ({
  over_number: over,
  ball_number: n,
  batter_id: "s",
  non_striker_id: "n",
  bowler_id: "b",
  ...delivery("none", 0),
  is_wicket: false,
  wicket_type: null,
  dismissed_player_id: null,
  ...patch,
});
const inn = (number: number, team: string, runs: number, wickets = 0, balls = 120) => ({
  number,
  batting_team_id: team,
  runs,
  wickets,
  balls,
  is_complete: true,
});

describe("scoring", () => {
  it("records extras in the right columns", () => {
    expect(delivery("wide", 2)).toMatchObject({ wides: 3, extra_runs: 3, runs_off_bat: 0 });
    expect(delivery("no-ball", 4)).toMatchObject({ noballs: 1, extra_runs: 1, runs_off_bat: 4 });
    expect(delivery("leg-bye", 1)).toMatchObject({ legbyes: 1, runs_off_bat: 0 });
  });

  it("changes ends on odd runs and at the end of an over", () => {
    expect(creaseState([ball(1, 0, delivery("none", 1))])).toMatchObject({ striker: "n" });
    expect(creaseState([ball(1, 0, delivery("wide", 0))])).toMatchObject({ striker: "s", ball: 2 });
    const over = [1, 2, 3, 4, 5, 6].map((n) => ball(n));
    expect(creaseState(over)).toMatchObject({
      over: 1,
      ball: 1,
      striker: "n",
      bowler: null,
      lastBowler: "b",
    });
  });

  it("does not count wides or no-balls towards the over", () => {
    const balls = [ball(1, 0, delivery("wide", 0)), ball(2, 0, delivery("no-ball", 6)), ball(3)];
    expect(totals(balls)).toEqual({ runs: 8, wickets: 0, balls: 1 });
    expect(scorecard(balls).bowling[0]).toMatchObject({ balls: 1, runs: 8 });
    expect(scorecard(balls).batting[0]).toMatchObject({ runs: 6, balls: 2, sixes: 1 });
  });

  it("empties the dismissed batter's end and credits only bowler wickets", () => {
    const out = ball(1, 0, { is_wicket: true, wicket_type: "run out", dismissed_player_id: "n" });
    expect(creaseState([out])).toMatchObject({ striker: "s", nonStriker: null });
    expect(scorecard([out]).bowling[0]?.wickets).toBe(0);
  });

  it("knows when an innings ends and who won", () => {
    const first = inn(1, "A", 150);
    const chase = inn(2, "B", 151, 4, 100);
    expect(target([first, chase], chase, "t20")).toBe(151);
    expect(inningsOver(chase, 20, 151)).toBe(true);
    const names = { A: "Alpha", B: "Beta" };
    expect(matchResult([first, chase], "t20", names).text).toBe("Beta won by 6 wickets");
    expect(matchResult([first, inn(2, "B", 140, 10)], "t20", names).text).toBe(
      "Alpha won by 10 runs",
    );
    expect(matchResult([first, inn(2, "B", 140, 3)], "test", names).text).toBe("Match drawn");
  });

  it("builds a points table with net run rate", () => {
    const table = standings(
      ["A", "B"],
      [
        {
          home_team_id: "A",
          away_team_id: "B",
          status: "completed",
          winner_team_id: "B",
          overs: 20,
          innings: [inn(1, "A", 100, 10, 90), inn(2, "B", 101, 1, 60)],
        },
      ],
    );
    expect(table[0]).toMatchObject({ teamId: "B", points: 2, won: 1 });
    expect(table[0]?.nrr).toBeCloseTo(101 / 10 - 100 / 20);
  });
});
