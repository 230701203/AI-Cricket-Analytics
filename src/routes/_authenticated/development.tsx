import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { AiAnalysis, useAiAnalysis } from "@/views/components/cricket/AiAnalysis";
import { FormatTabs, SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { Button } from "@/views/components/ui/button";
import {
  deletePlan,
  dismissalsQuery,
  peersQuery,
  savePlan,
  setProgress,
  trainingPlansQuery,
} from "@/models/developmentRepository";
import {
  FORMAT_LABELS,
  phaseStatsQuery,
  squadQuery,
  trackedTeamsQuery,
  type Format,
  type SquadPlayer,
} from "@/models/teamRepository";
import { assess, benchmarks } from "@/services/development";
import { fmt } from "@/services/cricket";

export const Route = createFileRoute("/_authenticated/development")({
  head: () => ({ meta: [{ title: "Player Development — CrickIQ" }] }),
  component: DevelopmentPage,
});

function DevelopmentPage() {
  const teams = useQuery(trackedTeamsQuery);
  const [pickedTeam, setTeam] = useState("");
  const [pickedPlayer, setPlayer] = useState("");
  const [format, setFormat] = useState<Format>("t20");

  const teamId = pickedTeam || teams.data?.[0]?.id || "";
  const squad = useQuery({ ...squadQuery(teamId), enabled: Boolean(teamId) });
  const players = (squad.data ?? []).filter((p) => p.stats[format]);
  const player = players.find((p) => p.id === pickedPlayer) ?? players[0];

  return (
    <AppShell title="Player Development" subtitle="Strengths, areas to work on and training plans.">
      <div className="grid grid-cols-2 gap-3">
        <NativeSelect
          label="Team"
          value={teamId}
          onChange={(e) => {
            setTeam(e.target.value);
            setPlayer("");
          }}
          options={(teams.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
        />
        <NativeSelect
          label="Player"
          value={player?.id ?? ""}
          onChange={(e) => setPlayer(e.target.value)}
          options={players.map((p) => ({ value: p.id, label: p.name }))}
        />
      </div>
      <div className="mt-3">
        <FormatTabs value={format} onChange={setFormat} />
      </div>
      <SectionState query={squad} empty={players.length === 0} />
      {player ? <Report key={`${player.id}${format}`} player={player} format={format} /> : null}
    </AppShell>
  );
}

function Report({ player, format }: { player: SquadPlayer; format: Format }) {
  const queryClient = useQueryClient();
  const peers = useQuery(peersQuery(format));
  const phases = useQuery(phaseStatsQuery(player.id));
  const dismissals = useQuery(dismissalsQuery(player.id, format));
  const plans = useQuery(trainingPlansQuery(player.id));
  const analysis = useAiAnalysis("training");

  const action = useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["development", "plans", player.id] }),
    onError: (e) => toast.error(e.message),
  });

  const stats = player.stats[format]!;
  const formatPhases = (phases.data ?? []).filter((p) => p.format === format);
  const result = assess(stats, benchmarks(peers.data ?? []), formatPhases);
  const ready = peers.data && phases.data && dismissals.data;

  return (
    <>
      <section className="panel mt-4 p-4 text-sm">
        <h2 className="font-display text-lg font-semibold">{player.name}</h2>
        <p className="capitalize text-muted-foreground">
          {player.role} · {stats.matches} matches
        </p>
        <p className="mt-2">
          Batting: {stats.runs} runs, average {fmt(stats.batting_avg, 1)}, strike rate{" "}
          {fmt(stats.strike_rate, 1)}
        </p>
        <p>
          Bowling: {stats.wickets} wickets, economy {fmt(stats.economy)}
        </p>
        {dismissals.data?.length ? (
          <p>Dismissals: {dismissals.data.map(([kind, n]) => `${kind} ${n}`).join(", ")}</p>
        ) : null}
        <SectionState query={peers} empty={false} />
        <SectionState query={phases} empty={false} />
        <SectionState query={dismissals} empty={false} />
      </section>

      {ready
        ? (
            [
              ["Strengths", result.strengths],
              ["To work on", result.improve],
            ] as const
          ).map(([title, items]) => (
            <section key={title} className="panel mt-4 p-4 text-sm">
              <h2 className="font-display text-lg font-semibold">{title}</h2>
              {items.length === 0 ? (
                <p className="text-muted-foreground">
                  Nothing stands out by 10% or more on these figures.
                </p>
              ) : (
                <ul className="list-disc pl-5">
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))
        : null}

      <AiAnalysis
        analysis={analysis}
        data={
          ready
            ? {
                player: player.name,
                role: player.role,
                format: FORMAT_LABELS[format],
                figures: stats,
                phases: formatPhases,
                dismissals: Object.fromEntries(dismissals.data),
                ...result,
              }
            : null
        }
      />
      {analysis.data ? (
        <Button
          className="mt-3"
          disabled={action.isPending}
          onClick={() =>
            action.mutate(async () => {
              await savePlan({
                player_id: player.id,
                plan: { format, text: analysis.data.text, model: analysis.data.model },
              });
              toast.success("Plan saved");
            })
          }
        >
          Save this plan
        </Button>
      ) : null}

      <section className="panel mt-4 p-4 text-sm">
        <h2 className="font-display text-lg font-semibold">Saved plans</h2>
        <SectionState query={plans} empty={false} />
        {plans.data?.length === 0 ? (
          <p className="text-muted-foreground">None for this player yet.</p>
        ) : null}
        {plans.data?.map((p) => {
          const plan = p.plan as { text?: string; format?: Format };
          return (
            <details key={p.id} className="border-b border-border/60 py-3">
              <summary className="cursor-pointer font-medium">
                {new Date(p.created_at).toLocaleDateString()} ·{" "}
                {plan.format ? FORMAT_LABELS[plan.format] : ""} · {p.progress}% done
              </summary>
              <p className="mt-2 whitespace-pre-wrap">{plan.text}</p>
              <div className="mt-3 flex items-end gap-3">
                <NativeSelect
                  label="Progress"
                  value={String(p.progress)}
                  disabled={action.isPending}
                  onChange={(e) => {
                    const progress = Number(e.target.value);
                    action.mutate(() => setProgress({ id: p.id, progress }));
                  }}
                  options={[0, 25, 50, 75, 100].map((n) => ({ value: String(n), label: `${n}%` }))}
                />
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (window.confirm("Delete this plan?")) action.mutate(() => deletePlan(p.id));
                  }}
                >
                  Delete
                </Button>
              </div>
            </details>
          );
        })}
      </section>
    </>
  );
}
