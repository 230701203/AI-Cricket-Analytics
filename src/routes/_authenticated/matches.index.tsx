import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { FormatTabs, SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { Button } from "@/views/components/ui/button";
import { Input } from "@/views/components/ui/input";
import {
  allTeamsQuery,
  allVenuesQuery,
  createMatch,
  matchListQuery,
  OVERS,
} from "@/models/matchRepository";
import { FORMAT_LABELS, type Format } from "@/models/teamRepository";
import { oversFromBalls } from "@/services/cricket";

export const Route = createFileRoute("/_authenticated/matches/")({
  head: () => ({ meta: [{ title: "Match Centre — CrickIQ" }] }),
  component: MatchesPage,
});

function ScheduleForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const teams = useQuery(allTeamsQuery);
  const venues = useQuery(allVenuesQuery);
  const [home, setHome] = useState("");
  const [away, setAway] = useState("");
  const [venue, setVenue] = useState("");
  const [format, setFormat] = useState<Format>("t20");
  const [when, setWhen] = useState("");
  const create = useMutation({
    mutationFn: createMatch,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["matches"] });
      toast.success("Match scheduled");
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });

  const teamOptions = [
    { value: "", label: "Choose a team" },
    ...(teams.data ?? []).map((t) => ({ value: t.id, label: t.name })),
  ];

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!home || !away) return void toast.error("Choose both teams");
    if (home === away) return void toast.error("The two teams must be different");
    create.mutate({
      home_team_id: home,
      away_team_id: away,
      venue_id: venue || null,
      format,
      overs: OVERS[format],
      scheduled_at: new Date(when).toISOString(),
    });
  }

  return (
    <form onSubmit={submit} className="panel mb-4 grid gap-3 p-4 sm:grid-cols-2">
      <NativeSelect
        label="Home team"
        value={home}
        onChange={(e) => setHome(e.target.value)}
        options={teamOptions}
      />
      <NativeSelect
        label="Away team"
        value={away}
        onChange={(e) => setAway(e.target.value)}
        options={teamOptions}
      />
      <NativeSelect
        label="Format"
        value={format}
        onChange={(e) => setFormat(e.target.value as Format)}
        options={Object.entries(FORMAT_LABELS).map(([value, label]) => ({ value, label }))}
      />
      <NativeSelect
        label="Venue"
        value={venue}
        onChange={(e) => setVenue(e.target.value)}
        options={[
          { value: "", label: "To be decided" },
          ...(venues.data ?? []).map((v) => ({ value: v.id, label: v.name })),
        ]}
      />
      <label className="space-y-1 text-sm">
        <span className="text-muted-foreground">Date and time</span>
        <Input
          type="datetime-local"
          required
          value={when}
          onChange={(e) => setWhen(e.target.value)}
        />
      </label>
      <Button type="submit" className="self-end" disabled={create.isPending}>
        {create.isPending ? "Saving…" : "Save match"}
      </Button>
    </form>
  );
}

function MatchesPage() {
  const [kind, setKind] = useState<"mine" | "results">("mine");
  const [format, setFormat] = useState<Format>("t20");
  const [page, setPage] = useState(0);
  const [adding, setAdding] = useState(false);
  const matches = useQuery(matchListQuery(kind, format, page));

  return (
    <AppShell
      title="Match Centre"
      subtitle="Score your own matches and browse international results."
      actions={
        <Button
          size="sm"
          onClick={() => {
            setKind("mine");
            setPage(0);
            setAdding(!adding);
          }}
        >
          {adding ? "Close" : "Schedule match"}
        </Button>
      }
    >
      {adding ? <ScheduleForm onDone={() => setAdding(false)} /> : null}

      <div className="flex flex-wrap items-center gap-3">
        {(
          [
            ["mine", "My matches"],
            ["results", "International results"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            size="sm"
            variant={kind === id ? "default" : "secondary"}
            aria-pressed={kind === id}
            onClick={() => {
              setKind(id);
              setPage(0);
            }}
          >
            {label}
          </Button>
        ))}
        {kind === "results" ? (
          <FormatTabs
            value={format}
            onChange={(f) => {
              setFormat(f);
              setPage(0);
            }}
          />
        ) : null}
      </div>

      <SectionState query={matches} empty={matches.data?.length === 0} />

      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {matches.data?.map((m) => (
          <li key={m.id}>
            <Link
              to="/matches/$matchId"
              params={{ matchId: m.id }}
              className="panel block p-4 text-sm hover:border-primary/60"
            >
              <p className="text-xs text-muted-foreground">
                {new Date(m.scheduled_at).toLocaleDateString()} · {FORMAT_LABELS[m.format]}
                {m.tournament ? ` · ${m.tournament.name}` : ""}
              </p>
              {[m.home, m.away].map((team) => (
                <p key={team?.id} className="flex justify-between gap-3 font-semibold">
                  <span>{team?.name}</span>
                  <span>
                    {[...m.innings]
                      .sort((a, b) => a.number - b.number)
                      .filter((i) => i.batting_team_id === team?.id)
                      .map((i) => `${i.runs}/${i.wickets} (${oversFromBalls(i.balls)})`)
                      .join(" & ")}
                  </span>
                </p>
              ))}
              <p className="mt-1 text-primary">
                {m.result_text ?? (m.status === "live" ? "Live" : "Scheduled")}
              </p>
              <p className="text-xs text-muted-foreground">{m.venue?.name}</p>
            </Link>
          </li>
        ))}
      </ul>

      {page > 0 || matches.data?.length === 20 ? (
        <div className="mt-4 flex items-center justify-between">
          <Button
            size="sm"
            variant="secondary"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Newer
          </Button>
          <span className="text-xs text-muted-foreground">Page {page + 1}</span>
          <Button
            size="sm"
            variant="secondary"
            disabled={matches.data?.length !== 20}
            onClick={() => setPage(page + 1)}
          >
            Older
          </Button>
        </div>
      ) : null}
    </AppShell>
  );
}
