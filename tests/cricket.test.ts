import { describe, expect, it } from "vitest";
import { oversFromBalls, phaseOfOver, roundRobin } from "../src/services/cricket";
import { signUpSchema } from "../src/models/authSchemas";

describe("cricket helpers", () => {
  it("formats balls as overs", () => {
    expect(oversFromBalls(0)).toBe("0.0");
    expect(oversFromBalls(17)).toBe("2.5");
  });

  it("splits a T20 innings into phases", () => {
    expect([0, 5, 6, 15, 16].map(phaseOfOver)).toEqual([
      "powerplay",
      "powerplay",
      "middle",
      "middle",
      "death",
    ]);
  });

  it("pairs every team with every other team exactly once", () => {
    for (const ids of [
      ["a", "b", "c", "d"],
      ["a", "b", "c", "d", "e"],
    ]) {
      const pairs = roundRobin(ids)
        .flat()
        .map((p) => [...p].sort().join("-"));
      expect(pairs).toHaveLength((ids.length * (ids.length - 1)) / 2);
      expect(new Set(pairs).size).toBe(pairs.length);
    }
  });
});

describe("sign-up validation", () => {
  const valid = {
    email: "a@b.com",
    password: "longenough",
    fullName: "Test User",
    organization: "",
  };

  it("accepts a valid form and drops any role sent by the client", () => {
    expect(signUpSchema.parse({ ...valid, role: "management" })).toEqual(valid);
  });

  it("rejects short passwords and bad emails", () => {
    expect(signUpSchema.safeParse({ ...valid, password: "short" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
  });
});
