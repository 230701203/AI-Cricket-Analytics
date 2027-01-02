import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { FormatTabs, SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { Button } from "@/views/components/ui/button";
import { profileQuery } from "@/models/data";
import {
  candidatesQuery,
  contextQuery,
  openFixturesQuery,
  saveXI,
} from "@/models/selectionRepository";
import { trackedTeamsQuery } from "@/models/teamRepository";
import { allVenuesQuery } from "@/models/matchRepository";
import { pickXI, totalsByPlayer, type Format, type Pick } from "@/services/selection";

export const Route = createFileRoute("/_authenticated/selection")({
  head: () => ({ meta: [{ title: "Playing XI — CrickIQ" }] }),
  component: SelectionPage,
});

function SelectionPage() {
  const queryClient = useQueryClient();
  const teams = useQuery(trackedTeamsQuery);
  const { data: profile } = useQuery(profileQuery);
  const [selected, setSelected] = useState("");
  const [format, setFormat] = useState<Format>("t20");
  const [months, setMonths] = useState("12");
  const [basis, setBasis] = useState("0.4");
  const [opponent, setOpponent] = useState("");
  const [venue, setVenue] = useState("");
  const [excluded, setExcluded] = useState<string[]>([]);
  const [locked, setLocked] = useState<string[]>([]);
  const [captain, setCaptain] = useState("");
  const [fixture, setFixture] = useState("");

  const teamId = selected || teams.data?.[0]?.id || "";
  const candidates = useQuery({ ...candidatesQuery(teamId, format), enabled: Boolean(teamId) });
  const fixtures = useQuery({
    ...openFixturesQuery(teamId, profile?.id ?? ""),
    enabled: Boolean(teamId && profile?.id),
  });

  // Players who have not appeared lately (often retired or dropped) are left out.
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - Number(months));
  const recent = (candidates.data ?? []).filter((c) => new Date(c.lastPlayed) >= cutoff);
  const venues = useQuery(allVenuesQuery);
  const opponentId = opponent === teamId ? "" : opponent;
  const ids = recent.map((c) => c.id);
  const againstOpponent = useQuery({
    ...contextQuery(ids, format, { opponentId }),
    enabled: Boolean(opponentId && ids.length),
  });
  const atGround = useQuery({
    ...contextQuery(ids, format, { venueId: venue }),
    enabled: Boolean(venue && ids.length),
  });
  const contexts = [
    ...(opponentId && againstOpponent.data
      ? [
          {
            label: `v ${teams.data?.find((t) => t.id === opponentId)?.name}`,
            figures: totalsByPlayer(againstOpponent.data),
          },
        ]
      : []),
    ...(venue && atGround.data
      ? [{ label: "At this ground", figures: totalsByPlayer(atGround.data) }]
      : []),
  ];
  const { xi, bench, warnings } = pickXI(recent, format, locked, {
    recentWeight: Number(basis),
    excluded,
    contexts,
  });
  const captainId = xi.some((p) => p.id === captain) ? captain : "";
  const fixtureId = fixtures.data?.some((f) => f.id === fixture) ? fixture : "";

  const save = useMutation({
    mutationFn: saveXI,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["matches"] });
      toast.success("Playing XI saved to the match");
    },
    onError: (e) => toast.error(e.message),
  });

  function reset() {
    setExcluded([]);
    setLocked([]);
    setCaptain("");
    setFixture("");
  }

  async function copy() {
    const team = teams.data?.find((t) => t.id === teamId)?.name ?? "";
    const lines = xi.map(
      (p, i) => `${i + 1}. ${p.name}${p.id === captainId ? " (c)" : ""} - ${p.role ?? "player"}`,
    );
    try {
      await navigator.clipboard.writeText([`${team} Playing XI`, ...lines].join("\n"));
      toast.success("Copied");
    } catch {
      toast.error("Could not copy");
    }
  }

  return (
    <AppShell title="Playing XI" subtitle="Suggested from each player's figures in the format.">
      <div className="grid grid-cols-2 gap-3">
        <NativeSelect
          label="Team"
          value={teamId}
          onChange={(e) => {
            setSelected(e.target.value);
            reset();
          }}
          options={(teams.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
        />
        <NativeSelect
          label="Played within"
          value={months}
          onChange={(e) => setMonths(e.target.value)}
          options={[
            { value: "6", label: "6 months" },
            { value: "12", label: "12 months" },
            { value: "36", label: "3 years" },
          ]}
        />
      </div>
      <div className="mt-3">
        <NativeSelect
          label="Judge players on"
          value={basis}
          onChange={(e) => setBasis(e.target.value)}
          options={[
            { value: "0.75", label: "Recent form (last 10 matches)" },
            { value: "0.4", label: "Balanced" },
            { value: "0.1", label: "Three-year record" },
          ]}
        />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <NativeSelect
          label="Opponent"
          value={opponentId}
          onChange={(e) => setOpponent(e.target.value)}
          options={[
            { value: "", label: "Any opponent" },
            ...(teams.data ?? [])
              .filter((t) => t.id !== teamId)
              .map((t) => ({ value: t.id, label: t.name })),
          ]}
        />
        <NativeSelect
          label="Ground"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          options={[
            { value: "", label: "Any ground" },
            ...(venues.data ?? []).map((v) => ({ value: v.id, label: v.name })),
          ]}
        />
      </div>
      <div className="mt-3">
        <FormatTabs
          value={format}
          onChange={(f) => {
            setFormat(f);
            reset();
          }}
        />
      </div>

      <SectionState query={candidates} empty={recent.length === 0} />
      {opponentId ? <SectionState query={againstOpponent} empty={false} /> : null}
      {venue ? <SectionState query={atGround} empty={false} /> : null}

      {xi.length > 0 ? (
        <section className="panel mt-4 p-4">
          <h2 className="font-display text-lg font-semibold">Suggested XI</h2>
          <p className="text-xs text-muted-foreground">
            Chosen on performance, keeping a wicketkeeper and five bowling options. Ratings compare
            players within this squad and format.
          </p>
          {warnings.map((w) => (
            <p key={w} role="alert" className="text-sm text-destructive">
              {w}
            </p>
          ))}
          <ol className="divide-y divide-border/60">
            {xi.map((p, i) => (
              <li key={p.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                <Performance
                  player={p}
                  title={`${i + 1}. ${p.name}${p.id === captainId ? " (c)" : ""}`}
                />
                <div className="flex shrink-0 flex-col gap-1">
                  <Button
                    size="xs"
                    variant={locked.includes(p.id) ? "default" : "secondary"}
                    aria-pressed={locked.includes(p.id)}
                    onClick={() =>
                      setLocked(
                        locked.includes(p.id)
                          ? locked.filter((id) => id !== p.id)
                          : [...locked, p.id],
                      )
                    }
                  >
                    {locked.includes(p.id) ? "Locked" : "Lock"}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => {
                      setLocked(locked.filter((id) => id !== p.id));
                      setExcluded([...excluded, p.id]);
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-3 space-y-3">
            <NativeSelect
              label="Captain"
              value={captainId}
              onChange={(e) => setCaptain(e.target.value)}
              options={[
                { value: "", label: "Choose a captain" },
                ...xi.map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
            <NativeSelect
              label="Save to one of your matches"
              value={fixtureId}
              onChange={(e) => setFixture(e.target.value)}
              options={[
                {
                  value: "",
                  label: fixtures.data?.length ? "Choose a match" : "No open matches for this team",
                },
                ...(fixtures.data ?? []).map((f) => ({
                  value: f.id,
                  label: `${f.home?.short_name} v ${f.away?.short_name}, ${new Date(f.scheduled_at).toLocaleDateString()}`,
                })),
              ]}
            />
            <div className="flex gap-2">
              <Button
                disabled={!fixtureId || xi.length !== 11 || save.isPending}
                onClick={() =>
                  save.mutate({
                    matchId: fixtureId,
                    teamId,
                    playerIds: xi.map((p) => p.id),
                    captainId: captainId || null,
                    keeperId: xi.find((p) => p.role === "wicketkeeper")?.id ?? null,
                  })
                }
              >
                {save.isPending ? "Saving…" : "Save XI"}
              </Button>
              <Button variant="secondary" onClick={() => void copy()}>
                Copy
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      {excluded.length > 0 ? (
        <Button className="mt-3" size="sm" variant="secondary" onClick={() => setExcluded([])}>
          Restore {excluded.length} removed
        </Button>
      ) : null}

      {bench.length > 0 ? (
        <section className="panel mt-4 p-4">
          <h2 className="font-display text-lg font-semibold">Others available, by rating</h2>
          <ul className="divide-y divide-border/60">
            {bench.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <Performance player={p} title={p.name} />
                <Button size="xs" variant="secondary" onClick={() => setLocked([...locked, p.id])}>
                  Add
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </AppShell>
  );
}

function Performance({ player: p, title }: { player: Pick; title: string }) {
  return (
    <div className="flex min-w-0 gap-3">
      <div className="w-10 shrink-0 text-center">
        <p className="text-xl font-bold text-primary">{p.rating}</p>
        <p className="text-[10px] text-muted-foreground">rating</p>
      </div>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground">
          <span className="capitalize">{p.role}</span> · bat {p.battingRating} · bowl{" "}
          {p.bowlingRating}
          {p.form ? <span className="font-semibold text-primary"> · {p.form}</span> : null}
          {p.career.matches < 5 ? " · few matches" : ""}
        </p>
        {p.contextLines.map((text) => (
          <p key={text} className="text-xs font-medium">
            {text}
          </p>
        ))}
        <p className="text-xs text-muted-foreground">{p.recentLine}</p>
        <p className="text-xs text-muted-foreground">{p.careerLine}</p>
      </div>
    </div>
  );
}
