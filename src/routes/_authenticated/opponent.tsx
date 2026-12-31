import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { AiAnalysis, useAiAnalysis } from "@/views/components/cricket/AiAnalysis";
import { FormatTabs, RankTable, SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { Button } from "@/views/components/ui/button";
import { leadersQuery } from "@/models/analyticsRepository";
import { headToHeadQuery, savePrediction, teamResultsQuery } from "@/models/insightRepository";
import { allVenuesQuery } from "@/models/matchRepository";
import { FORMAT_LABELS, trackedTeamsQuery, type Format } from "@/models/teamRepository";
import { record, winEstimate } from "@/services/prediction";
import { fmt } from "@/services/cricket";

export const Route = createFileRoute("/_authenticated/opponent")({
  head: () => ({ meta: [{ title: "Opponent & Prediction — CrickIQ" }] }),
  component: OpponentPage,
});

function OpponentPage() {
  const teams = useQuery(trackedTeamsQuery);
  const venues = useQuery(allVenuesQuery);
  const [format, setFormat] = useState<Format>("t20");
  const [pickedA, setA] = useState("");
  const [pickedB, setB] = useState("");
  const [venueId, setVenueId] = useState("");

  const a = pickedA || teams.data?.[0]?.id || "";
  const b = pickedB && pickedB !== a ? pickedB : (teams.data?.find((t) => t.id !== a)?.id ?? "");
  const name = (id: string) => teams.data?.find((t) => t.id === id)?.name ?? "";

  return (
    <AppShell
      title="Opponent & Prediction"
      subtitle="Compare two teams using international results from the last three years."
    >
      <div className="grid grid-cols-2 gap-3">
        <NativeSelect
          label="Your team"
          value={a}
          onChange={(e) => setA(e.target.value)}
          options={(teams.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
        />
        <NativeSelect
          label="Opponent"
          value={b}
          onChange={(e) => setB(e.target.value)}
          options={(teams.data ?? [])
            .filter((t) => t.id !== a)
            .map((t) => ({ value: t.id, label: t.name }))}
        />
      </div>
      <div className="mt-3 space-y-3">
        <NativeSelect
          label="Ground"
          value={venueId}
          onChange={(e) => setVenueId(e.target.value)}
          options={[
            { value: "", label: "Any ground" },
            ...(venues.data ?? []).map((v) => ({ value: v.id, label: v.name })),
          ]}
        />
        <FormatTabs value={format} onChange={setFormat} />
      </div>

      <SectionState query={teams} empty={teams.data?.length === 0} />
      {a && b ? (
        <Matchup
          key={`${a}${b}${format}${venueId}`}
          a={a}
          b={b}
          nameA={name(a)}
          nameB={name(b)}
          format={format}
          venueId={venueId}
          venueName={venues.data?.find((v) => v.id === venueId)?.name ?? "Any ground"}
        />
      ) : null}
    </AppShell>
  );
}

function Matchup(props: {
  a: string;
  b: string;
  nameA: string;
  nameB: string;
  format: Format;
  venueId: string;
  venueName: string;
}) {
  const { a, b, nameA, nameB, format, venueId } = props;
  const resultsA = useQuery(teamResultsQuery(a, format));
  const resultsB = useQuery(teamResultsQuery(b, format));
  const h2h = useQuery(headToHeadQuery(a, b, format));
  const batters = useQuery(leadersQuery(format, "runs", b));
  const bowlers = useQuery(leadersQuery(format, "wickets", b));
  const analysis = useAiAnalysis("matchup");
  const save = useMutation({
    mutationFn: savePrediction,
    onSuccess: () => toast.success("Prediction saved"),
    onError: (e) => toast.error(e.message),
  });

  const ready = resultsA.data && resultsB.data && h2h.data;
  const formA = record((resultsA.data ?? []).slice(0, 10), a);
  const formB = record((resultsB.data ?? []).slice(0, 10), b);
  const head = record(h2h.data ?? [], a);
  const atVenue = (rows: typeof resultsA.data) =>
    venueId ? (rows ?? []).filter((m) => m.venue_id === venueId) : [];
  const venueA = record(atVenue(resultsA.data), a);
  const venueB = record(atVenue(resultsB.data), b);
  const estimate = winEstimate({ formA, formB, headToHeadA: head, venueA, venueB });
  const show = (r: typeof formA) => `${r.won} won, ${r.lost} lost, ${r.other} other`;

  const players = (rows: typeof batters.data) =>
    (rows ?? []).slice(0, 5).map((r) => ({
      name: r.full_name,
      matches: r.matches,
      runs: r.runs,
      average: r.batting_avg,
      strikeRate: r.strike_rate,
      wickets: r.wickets,
      economy: r.economy,
    }));
  const aiData =
    ready && batters.data && bowlers.data
      ? {
          format: FORMAT_LABELS[format],
          team: nameA,
          opponent: nameB,
          ground: props.venueName,
          lastTen: { [nameA]: formA, [nameB]: formB },
          headToHeadFor: { team: nameA, ...head },
          atGround: venueId ? { [nameA]: venueA, [nameB]: venueB } : null,
          estimatedWinPercent: { [nameA]: estimate.percentA, [nameB]: 100 - estimate.percentA },
          opponentBatters: players(batters.data),
          opponentBowlers: players(bowlers.data),
        }
      : null;

  return (
    <>
      <SectionState query={resultsA} empty={false} />
      <SectionState query={resultsB} empty={false} />
      <SectionState query={h2h} empty={false} />
      {ready ? (
        <section className="panel mt-4 space-y-3 p-4 text-sm">
          <h2 className="font-display text-lg font-semibold">Win estimate</h2>
          <div className="flex justify-between text-2xl font-bold">
            <span className="text-primary">{estimate.percentA}%</span>
            <span>{100 - estimate.percentA}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full bg-primary" style={{ width: `${estimate.percentA}%` }} />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{nameA}</span>
            <span>{nameB}</span>
          </div>
          <dl className="space-y-2">
            {[
              [`${nameA}, last 10`, show(formA)],
              [`${nameB}, last 10`, show(formB)],
              [`${nameA} against ${nameB}`, show(head)],
              ...(venueId
                ? [
                    [`${nameA} at this ground`, show(venueA)],
                    [`${nameB} at this ground`, show(venueB)],
                  ]
                : []),
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">
            A simple estimate from past results. It ignores injuries, selection and conditions.
          </p>
          <Button
            variant="secondary"
            disabled={save.isPending}
            onClick={() =>
              save.mutate({
                inputs: { teamA: nameA, teamB: nameB, format, ground: props.venueName },
                output: { percentA: estimate.percentA },
                factors: estimate.factors,
                model_version: "results-v1",
              })
            }
          >
            Save estimate
          </Button>
        </section>
      ) : null}

      <section className="panel mt-4 p-4">
        <h2 className="font-display text-lg font-semibold">{nameB}: batters to plan for</h2>
        <SectionState query={batters} empty={batters.data?.length === 0} />
        <RankTable
          head={["Runs", "Avg", "SR"]}
          rows={(batters.data ?? []).slice(0, 5).map((r) => ({
            key: r.player_id ?? "",
            name: r.full_name ?? "",
            cells: [r.runs ?? 0, fmt(r.batting_avg, 1), fmt(r.strike_rate, 0)],
          }))}
        />
      </section>
      <section className="panel mt-4 p-4">
        <h2 className="font-display text-lg font-semibold">{nameB}: bowlers to plan for</h2>
        <SectionState query={bowlers} empty={bowlers.data?.length === 0} />
        <RankTable
          head={["Wkts", "Econ", "Avg"]}
          rows={(bowlers.data ?? []).slice(0, 5).map((r) => ({
            key: r.player_id ?? "",
            name: r.full_name ?? "",
            cells: [r.wickets ?? 0, fmt(r.economy), fmt(r.bowling_avg, 1)],
          }))}
        />
      </section>

      <AiAnalysis analysis={analysis} data={aiData} />
    </>
  );
}
