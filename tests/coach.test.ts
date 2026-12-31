import { describe, expect, it } from "vitest";
import { mentionedPlayers, mentionedTeams } from "../src/services/coach";

const players = ["V Kohli", "RG Sharma", "Abhishek Sharma", "Babar Azam"].map((full_name) => ({
  full_name,
}));

describe("coach question matching", () => {
  it("finds teams and players by name", () => {
    expect(mentionedTeams("India v New Zealand?", [{ name: "New Zealand" }])).toHaveLength(1);
    expect(mentionedPlayers("How is Kohli's form?", players)).toEqual([{ full_name: "V Kohli" }]);
    expect(mentionedPlayers("Rate Abhishek Sharma", players)).toHaveLength(1);
    expect(mentionedPlayers("Which Sharma is better?", players)).toHaveLength(2);
    expect(mentionedPlayers("Best death bowling drill", players)).toEqual([]);
  });
});
