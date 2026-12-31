import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { downloadPdf } from "@/lib/pdf";
import { venueAveragesQuery } from "@/models/analyticsRepository";
import { tournamentListQuery } from "@/models/matchRepository";
import {
  reportTeamsQuery,
  teamMatchesReportQuery,
  teamPlayersReportQuery,
} from "@/models/reportRepository";
import { FORMAT_LABELS, type Format } from "@/models/teamRepository";
import { playerReport, resultsReport, standingsReport, venueReport } from "@/services/report";
import { standings } from "@/services/scoring";
import { FormatTabs, SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { AppShell } from "@/views/components/layout/AppShell";
import { Button } from "@/views/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/views/components/ui/table";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Reports — CrickIQ" }] }),
  component: ReportsPage,
});

const KINDS = [
  { value: "players", label: "Player statistics" },
  { value: "results", label: "Recent results" },
  { value: "venues", label: "Grounds" },
  { value: "standings", label: "Tournament points table" },
];

function ReportsPage() {
  const [kind, setKind] = useState("players");
  const [format, setFormat] = useState<Format>("t20");
  const [pickedTeam, setTeam] = useState("");
  const [pickedTournament, setTournament] = useState("");

  const teams = useQuery(reportTeamsQuery);
  const teamId = pickedTeam || teams.data?.[0]?.id || "";
  const teamName = teams.data?.find((t) => t.id === teamId)?.name ?? "";
  const players = useQuery({
    ...teamPlayersReportQuery(teamId, format),
    enabled: kind === "players" && Boolean(teamId),
  });
  const results = useQuery({
    ...teamMatchesReportQuery(teamId, format),
    enabled: kind === "results" && Boolean(teamId),
  });
  const venues = useQuery({ ...venueAveragesQuery(format), enabled: kind === "venues" });
  const tournaments = useQuery({ ...tournamentListQuery, enabled: kind === "standings" });

  const tournament =
    tournaments.data?.find((t) => t.id === pickedTournament) ?? tournaments.data?.[0];
  const names = Object.fromEntries(
    (tournament?.tournament_teams ?? []).map((t) => [t.team_id, t.teams?.name ?? "Team"]),
  );

  const suffix = FORMAT_LABELS[format];
  const report =
    kind === "players"
      ? playerReport(`${teamName} ${suffix} player statistics`, players.data ?? [])
      : kind === "results"
        ? resultsReport(`${teamName} ${suffix} recent results`, results.data ?? [])
        : kind === "venues"
          ? venueReport(`Most used ${suffix} grounds`, venues.data ?? [])
          : standingsReport(
              `${tournament?.name ?? "Tournament"} points table`,
              names,
              tournament ? standings(Object.keys(names), tournament.matches) : [],
            );
  const query = { players, results, venues, standings: tournaments }[
    kind as "players" | "results" | "venues" | "standings"
  ];
  const usesTeam = kind === "players" || kind === "results";

  return (
    <AppShell title="Reports" subtitle="Preview a report and download it as a PDF.">
      <div className="grid gap-3 sm:grid-cols-3">
        <NativeSelect
          label="Report"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          options={KINDS}
        />
        {usesTeam ? (
          <NativeSelect
            label="Team"
            value={teamId}
            onChange={(e) => setTeam(e.target.value)}
            options={(teams.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
          />
        ) : null}
        {kind === "standings" ? (
          <NativeSelect
            label="Tournament"
            value={tournament?.id ?? ""}
            onChange={(e) => setTournament(e.target.value)}
            options={(tournaments.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
          />
        ) : null}
      </div>
      {kind !== "standings" ? (
        <div className="mt-3">
          <FormatTabs value={format} onChange={setFormat} />
        </div>
      ) : null}

      <Button
        className="mt-4"
        disabled={!report.rows.length}
        onClick={() =>
          void downloadPdf(report).catch(() => toast.error("Could not create the PDF."))
        }
      >
        Download PDF
      </Button>

      <SectionState query={usesTeam && teams.error ? teams : query} empty={false} />
      {query.isSuccess && !report.rows.length ? (
        <p className="py-4 text-sm text-muted-foreground">Nothing to report yet.</p>
      ) : null}
      {report.rows.length ? (
        <div className="panel mt-4 overflow-x-auto p-4">
          <h2 className="font-display text-lg font-semibold">{report.title}</h2>
          <Table>
            <TableHeader>
              <TableRow>
                {report.head.map((h) => (
                  <TableHead key={h}>{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((row, i) => (
                <TableRow key={i}>
                  {row.map((cell, j) => (
                    <TableCell key={j}>{cell}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </AppShell>
  );
}
