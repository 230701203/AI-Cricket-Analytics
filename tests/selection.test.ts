import { describe, expect, it } from "vitest";
import { pickXI, rankPlayers, type Candidate, type Role } from "../src/services/selection";

const player = (id: string, role: Role, runs: number, wickets = 0): Candidate => {
  const f = {
    matches: 10,
    innings: 10,
    runs,
    ballsFaced: runs,
    ballsBowled: wickets ? 240 : 0,
    runsConceded: wickets ? 300 : 0,
    wickets,
  };
  return { id, name: id, role, career: f, recent: f };
};
const squad = [
  player("k1", "wicketkeeper", 300),
  player("k2", "wicketkeeper", 100),
  ...[1, 2, 3, 4, 5, 6, 7].map((i) => player(`bat${i}`, "batter", 500 - i * 40)),
  ...[1, 2].map((i) => player(`ar${i}`, "all-rounder", 200, 8)),
  ...[1, 2, 3, 4, 5].map((i) => player(`bowl${i}`, "bowler", 20, 20 - i)),
];

describe("pickXI", () => {
  it("picks a balanced eleven", () => {
    const { xi, warnings } = pickXI(squad, "t20");
    const ids = xi.map((p) => p.id);
    expect(ids).toHaveLength(11);
    expect(new Set(ids).size).toBe(11);
    expect(ids).toContain("k1");
    expect(xi.filter((p) => p.role === "bowler").length).toBeGreaterThanOrEqual(3);
    expect(
      xi.filter((p) => p.role === "bowler" || p.role === "all-rounder").length,
    ).toBeGreaterThanOrEqual(5);
    expect(warnings).toEqual([]);
  });

  it("keeps locked players and warns about a short squad", () => {
    expect(pickXI(squad, "t20", ["k2"]).xi.map((p) => p.id)).toContain("k2");
    expect(pickXI(squad.slice(2, 6), "odi").warnings.length).toBeGreaterThan(0);
  });
});

describe("rankPlayers", () => {
  const steady = player("steady", "batter", 400);
  const rising = {
    ...player("rising", "batter", 250),
    career: { ...player("x", "batter", 750).recent, matches: 30, innings: 30 },
    recent: player("x", "batter", 500).recent,
  };

  it("rates out of 100 and flags form", () => {
    const ranked = rankPlayers([steady, rising], "test", 0.75);
    expect(ranked[0]).toMatchObject({ id: "rising", rating: 100, form: "In form" });
    expect(ranked[1]!.rating).toBeLessThan(100);
  });

  it("follows the chosen basis", () => {
    expect(rankPlayers([steady, rising], "test", 0.1)[0]!.id).toBe("steady");
  });

  it("keeps ratings the same when someone is removed", () => {
    const before = pickXI(squad, "t20").xi.find((p) => p.id === "bat2")!.rating;
    const after = pickXI(squad, "t20", [], { excluded: ["bat1"] }).xi;
    expect(after.map((p) => p.id)).not.toContain("bat1");
    expect(after.find((p) => p.id === "bat2")!.rating).toBe(before);
  });
});
