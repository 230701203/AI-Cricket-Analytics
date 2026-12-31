import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { AppShell } from "@/views/components/layout/AppShell";
import {
  FormatTabs,
  RankTable,
  SectionState,
  SimpleBars,
} from "@/views/components/cricket/Analytics";
import { Button } from "@/views/components/ui/button";
import { leadersQuery, venueAveragesQuery, winRatesQuery } from "@/models/analyticsRepository";
import { trackedTeamsQuery, type Format } from "@/models/teamRepository";
import { fmt } from "@/services/cricket";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics Hub — CrickIQ" },
      { name: "description", content: "Win rates, ground averages and player rankings." },
    ],
  }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const [format, setFormat] = useState<Format>("t20");
  const [teamId, setTeamId] = useState<string | null>(null);
  const teams = useQuery(trackedTeamsQuery);
  const winRates = useQuery(winRatesQuery(format));
  const venues = useQuery(venueAveragesQuery(format));
  const batting = useQuery(leadersQuery(format, "runs", teamId));
  const bowling = useQuery(leadersQuery(format, "wickets", teamId));

  return (
    <AppShell
      title="Analytics"
      subtitle="Calculated from international matches in the last three years."
    >
      <FormatTabs value={format} onChange={setFormat} />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="panel p-4">
          <h2 className="font-display text-lg font-semibold">Win percentage</h2>
          <SectionState query={winRates} empty={winRates.data?.length === 0} />
          {winRates.data?.length ? (
            <SimpleBars data={winRates.data} dataKey="winRate" label="Win %" />
          ) : null}
        </section>

        <section className="panel p-4">
          <h2 className="font-display text-lg font-semibold">Busiest grounds</h2>
          <p className="text-sm text-muted-foreground">Average first-innings total</p>
          <SectionState query={venues} empty={venues.data?.length === 0} />
          <ul className="divide-y divide-border/60">
            {venues.data?.map((v) => (
              <li key={v.name} className="flex justify-between gap-3 py-2 text-sm">
                <span>
                  {v.name}
                  <span className="text-muted-foreground"> · {v.matches} matches</span>
                </span>
                <strong>{v.average}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Team">
        {[{ id: null, name: "All five teams" }, ...(teams.data ?? [])].map((t) => (
          <Button
            key={t.id ?? "all"}
            size="sm"
            variant={teamId === t.id ? "default" : "secondary"}
            aria-pressed={teamId === t.id}
            onClick={() => setTeamId(t.id)}
          >
            {t.name}
          </Button>
        ))}
      </div>

      <section className="panel mt-4 p-4">
        <h2 className="font-display text-lg font-semibold">Batting leaders</h2>
        <SectionState query={batting} empty={batting.data?.length === 0} />
        <RankTable
          head={["Mat", "Runs", "Avg", "SR", "Best"]}
          rows={(batting.data ?? []).map((r) => ({
            key: r.player_id ?? "",
            name: r.full_name ?? "",
            sub: r.team_name ?? "",
            cells: [
              r.matches ?? 0,
              r.runs ?? 0,
              fmt(r.batting_avg, 1),
              fmt(r.strike_rate, 1),
              r.high_score ?? 0,
            ],
          }))}
        />
      </section>

      <section className="panel mt-4 p-4">
        <h2 className="font-display text-lg font-semibold">Bowling leaders</h2>
        <SectionState query={bowling} empty={bowling.data?.length === 0} />
        <RankTable
          head={["Mat", "Wkts", "Econ", "Avg", "Best"]}
          rows={(bowling.data ?? []).map((r) => ({
            key: r.player_id ?? "",
            name: r.full_name ?? "",
            sub: r.team_name ?? "",
            cells: [
              r.matches ?? 0,
              r.wickets ?? 0,
              fmt(r.economy),
              fmt(r.bowling_avg, 1),
              r.best_bowling ?? "-",
            ],
          }))}
        />
      </section>

      <p className="mt-3 text-xs text-muted-foreground">
        Match data from{" "}
        <a className="underline" href="https://cricsheet.org" target="_blank" rel="noreferrer">
          Cricsheet
        </a>{" "}
        (ODC-BY).
      </p>
    </AppShell>
  );
}
