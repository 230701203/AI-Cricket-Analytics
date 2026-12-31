import { describe, expect, it } from "vitest";
import { playerReport } from "@/services/report";

describe("reports", () => {
  it("shows a dash for figures that do not exist", () => {
    const report = playerReport("x", [
      { full_name: "A", runs: 10, batting_avg: null, wickets: 0, economy: null },
    ]);
    expect(report.rows[0]).toEqual(["A", "-", "10", "-", "-", "0", "-"]);
    expect(report.rows[0]).toHaveLength(report.head.length);
  });
});
