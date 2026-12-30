import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { AppShell } from "@/views/components/layout/AppShell";
import { PlayerDialog } from "@/views/components/cricket/PlayerDialog";
import { Button } from "@/views/components/ui/button";
import { Input } from "@/views/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/views/components/ui/table";
import {
  FORMAT_LABELS,
  squadQuery,
  teamRecordQuery,
  trackedTeamsQuery,
  type Format,
  type PlayerRole,
  type SquadPlayer,
} from "@/models/teamRepository";
import { fmt } from "@/services/cricket";

export const Route = createFileRoute("/_authenticated/teams")({
  head: () => ({
    meta: [
      { title: "Teams & Players — CrickIQ" },
      {
        name: "description",
        content: "Squads and three-year international batting and bowling figures.",
      },
    ],
  }),
  component: TeamsPage,
});

const ROLES: { id: PlayerRole | "all"; label: string }[] = [
  { id: "all", label: "All roles" },
  { id: "batter", label: "Batters" },
  { id: "bowler", label: "Bowlers" },
  { id: "all-rounder", label: "All-rounders" },
  { id: "wicketkeeper", label: "Wicketkeepers" },
];

function chip(active: boolean) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    active
      ? "bg-primary text-primary-foreground"
      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
  }`;
}

function TeamsPage() {
  const teams = useQuery(trackedTeamsQuery);
  const [selected, setSelected] = useState<string | null>(null);
  const [format, setFormat] = useState<Format>("t20");
  const [role, setRole] = useState<PlayerRole | "all">("all");
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<SquadPlayer | null>(null);

  const teamId = selected ?? teams.data?.[0]?.id ?? "";
  const squad = useQuery({ ...squadQuery(teamId), enabled: Boolean(teamId) });
  const record = useQuery({ ...teamRecordQuery(teamId), enabled: Boolean(teamId) });
  const result = record.data?.find((r) => r.format === format);

  // Only players who appeared in the chosen format are listed, most runs first.
  const rows = (squad.data ?? [])
    .filter((p) => p.stats[format])
    .filter((p) => role === "all" || p.role === role)
    .filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => (b.stats[format]?.runs ?? 0) - (a.stats[format]?.runs ?? 0));

  const error = teams.error ?? squad.error ?? record.error;

  return (
    <AppShell title="Teams & Players" subtitle="International matches from the last three years.">
      {error ? (
        <div role="alert" className="panel space-y-3 p-4 text-sm">
          <p>Could not load team data. {error.message}</p>
          <Button
            size="sm"
            onClick={() => {
              void teams.refetch();
              if (teamId) void Promise.all([squad.refetch(), record.refetch()]);
            }}
          >
            Try again
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {teams.data?.map((t) => (
          <button key={t.id} onClick={() => setSelected(t.id)} className={chip(teamId === t.id)}>
            {t.flag} {t.name}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {(Object.keys(FORMAT_LABELS) as Format[]).map((f) => (
          <button key={f} onClick={() => setFormat(f)} className={chip(format === f)}>
            {FORMAT_LABELS[f]}
          </button>
        ))}
      </div>

      {result ? (
        <div className="panel mt-4 grid grid-cols-4 gap-2 p-4 text-center">
          {[
            ["Played", result.played],
            ["Won", result.won],
            ["Lost", result.lost],
            ["Draw / NR", result.no_winner],
          ].map(([label, value]) => (
            <div key={label}>
              <div className="text-xl font-bold">{value}</div>
              <div className="text-xs text-muted-foreground">{label}</div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {ROLES.map((r) => (
            <button key={r.id} onClick={() => setRole(r.id)} className={chip(role === r.id)}>
              {r.label}
            </button>
          ))}
        </div>
        <Input
          aria-label="Search player name"
          placeholder="Search player name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-64"
        />
      </div>

      <div className="panel mt-4 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Player</TableHead>
              {["Mat", "Runs", "Avg", "SR", "Wkts", "Econ"].map((h) => (
                <TableHead key={h} className="text-right">
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((p) => {
              const s = p.stats[format]!;
              return (
                <TableRow key={p.id}>
                  <TableCell>
                    <button
                      className="text-left font-semibold text-primary hover:underline"
                      onClick={() => setDetail(p)}
                    >
                      {p.name}
                    </button>
                    <div className="text-xs capitalize text-muted-foreground">{p.role ?? ""}</div>
                  </TableCell>
                  <TableCell className="text-right">{s.matches}</TableCell>
                  <TableCell className="text-right font-bold">{s.runs}</TableCell>
                  <TableCell className="text-right">{fmt(s.batting_avg, 1)}</TableCell>
                  <TableCell className="text-right">{fmt(s.strike_rate, 1)}</TableCell>
                  <TableCell className="text-right font-bold">{s.wickets}</TableCell>
                  <TableCell className="text-right">{fmt(s.economy)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {rows.length === 0 && !error ? (
          <p className="p-4 text-sm text-muted-foreground">
            {teams.isLoading || squad.isLoading
              ? "Loading players…"
              : teams.data?.length === 0
                ? "No teams yet. Run the database migrations."
                : squad.data?.length === 0
                  ? "No players yet. Run the Cricsheet import."
                  : "No players match these filters."}
          </p>
        ) : null}
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Match data from{" "}
        <a className="underline" href="https://cricsheet.org" target="_blank" rel="noreferrer">
          Cricsheet
        </a>{" "}
        (ODC-BY). Player roles are estimated from those matches.
      </p>

      <PlayerDialog player={detail} onClose={() => setDetail(null)} />
    </AppShell>
  );
}
