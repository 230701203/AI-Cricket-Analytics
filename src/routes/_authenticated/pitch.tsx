import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { AiAnalysis, useAiAnalysis } from "@/views/components/cricket/AiAnalysis";
import { FormatTabs, SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { Button } from "@/views/components/ui/button";
import { Slider } from "@/views/components/ui/slider";
import { Switch } from "@/views/components/ui/switch";
import {
  savedPitchReportsQuery,
  savePitchReport,
  venueResultsQuery,
} from "@/models/insightRepository";
import { allVenuesQuery } from "@/models/matchRepository";
import { FORMAT_LABELS, type Format } from "@/models/teamRepository";
import { venueRecord } from "@/services/prediction";

export const Route = createFileRoute("/_authenticated/pitch")({
  head: () => ({ meta: [{ title: "Pitch Analysis — CrickIQ" }] }),
  component: PitchPage,
});

const SLIDERS = [
  ["grass_cover", "Grass cover"],
  ["moisture", "Moisture"],
  ["hardness", "Hardness"],
  ["cracks", "Cracks"],
  ["bounce", "Bounce"],
] as const;
const WEATHER = ["Clear", "Overcast", "Humid", "Hot and dry", "Rain around"];
const START = { grass_cover: 40, moisture: 40, hardness: 60, cracks: 20, bounce: 50 };

function PitchPage() {
  const queryClient = useQueryClient();
  const venues = useQuery(allVenuesQuery);
  const saved = useQuery(savedPitchReportsQuery);
  const [picked, setVenue] = useState("");
  const [format, setFormat] = useState<Format>("t20");
  const [conditions, setConditions] = useState(START);
  const [weather, setWeather] = useState("Clear");
  const [dew, setDew] = useState(false);
  const analysis = useAiAnalysis("pitch");

  const venueId = picked || venues.data?.[0]?.id || "";
  const venueName = venues.data?.find((v) => v.id === venueId)?.name ?? "";
  const results = useQuery({
    ...venueResultsQuery(venueId, format),
    enabled: Boolean(venueId),
  });
  const ground = venueRecord(results.data ?? []);

  const save = useMutation({
    mutationFn: savePitchReport,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["insight", "pitch-reports"] });
      toast.success("Report saved");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <AppShell
      title="Pitch Analysis"
      subtitle="A ground's record from real matches, plus the conditions you observe."
    >
      <NativeSelect
        label="Ground"
        value={venueId}
        onChange={(e) => {
          setVenue(e.target.value);
          analysis.reset();
        }}
        options={(venues.data ?? []).map((v) => ({ value: v.id, label: v.name }))}
      />
      <div className="mt-3">
        <FormatTabs
          value={format}
          onChange={(f) => {
            setFormat(f);
            analysis.reset();
          }}
        />
      </div>

      <section className="panel mt-4 p-4">
        <h2 className="font-display text-lg font-semibold">Ground record</h2>
        <SectionState query={results} empty={ground.matches === 0} />
        {ground.matches > 0 ? (
          <dl className="mt-2 grid grid-cols-2 gap-3 text-center">
            {[
              ["Matches", ground.matches],
              ["Avg first innings", ground.averageFirstInnings],
              ["Won batting first", ground.battingFirstWins],
              ["Won chasing", ground.chasingWins],
            ].map(([label, value]) => (
              <div key={label}>
                <dd className="text-xl font-bold">{value}</dd>
                <dt className="text-xs text-muted-foreground">{label}</dt>
              </div>
            ))}
          </dl>
        ) : null}
      </section>

      <section className="panel mt-4 space-y-4 p-4 text-sm">
        <h2 className="font-display text-lg font-semibold">Observed conditions</h2>
        {SLIDERS.map(([key, label]) => (
          <div key={key} className="space-y-2">
            <div className="flex justify-between">
              <span>{label}</span>
              <span className="font-mono">{conditions[key]}%</span>
            </div>
            <Slider
              aria-label={label}
              value={[conditions[key]]}
              max={100}
              step={5}
              onValueChange={([v]) => {
                setConditions({ ...conditions, [key]: v ?? 0 });
                analysis.reset();
              }}
            />
          </div>
        ))}
        <NativeSelect
          label="Weather"
          value={weather}
          onChange={(e) => {
            setWeather(e.target.value);
            analysis.reset();
          }}
          options={WEATHER.map((w) => ({ value: w, label: w }))}
        />
        <label className="flex items-center justify-between">
          Dew expected
          <Switch
            checked={dew}
            onCheckedChange={(v) => {
              setDew(v);
              analysis.reset();
            }}
          />
        </label>
        <Button
          variant="secondary"
          disabled={!venueName || save.isPending}
          onClick={() =>
            save.mutate({
              venue_name: venueName,
              ...conditions,
              weather,
              dew_expected: dew,
              ai_verdict: analysis.data ? { ...analysis.data } : null,
            })
          }
        >
          Save report
        </Button>
      </section>

      <AiAnalysis
        analysis={analysis}
        data={
          venueName && results.data
            ? {
                ground: venueName,
                format: FORMAT_LABELS[format],
                record: ground,
                observedConditionsPercent: conditions,
                weather,
                dewExpected: dew,
              }
            : null
        }
      />

      <section className="panel mt-4 p-4">
        <h2 className="font-display text-lg font-semibold">Saved reports</h2>
        <SectionState query={saved} empty={false} />
        {saved.data?.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing saved yet.</p>
        ) : null}
        <ul className="divide-y divide-border/60">
          {saved.data?.map((r) => (
            <li key={r.id} className="py-2 text-sm">
              <p className="font-semibold">{r.venue_name}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(r.created_at).toLocaleDateString()} · grass {r.grass_cover}%, cracks{" "}
                {r.cracks}%, {r.weather}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
