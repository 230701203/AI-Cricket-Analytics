import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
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
  allTeamsQuery,
  createTournament,
  deleteTournament,
  tournamentListQuery,
} from "@/models/matchRepository";
import { profileQuery } from "@/models/data";
import { roundRobin } from "@/services/cricket";
import { standings } from "@/services/scoring";

export const Route = createFileRoute("/_authenticated/tournaments")({
  head: () => ({ meta: [{ title: "Tournaments — CrickIQ" }] }),
  component: TournamentsPage,
});

function CreateForm({ onDone }: { onDone: (id: string) => void }) {
  const queryClient = useQueryClient();
  const teams = useQuery(allTeamsQuery);
  const [name, setName] = useState("");
  const [format, setFormat] = useState<"t20" | "odi">("t20");
  const [start, setStart] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const create = useMutation({
    mutationFn: createTournament,
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ["tournaments"] });
      await queryClient.invalidateQueries({ queryKey: ["matches"] });
      toast.success("Tournament created");
      onDone(id);
    },
    onError: (e) => toast.error(e.message),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return void toast.error("Enter a name");
    if (picked.length < 2) return void toast.error("Choose at least two teams");
    create.mutate({
      name: name.trim(),
      format,
      start,
      teamIds: picked,
      pairs: roundRobin(picked).flat(),
    });
  }

  return (
    <form onSubmit={submit} className="panel mb-4 space-y-3 p-4">
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">Name</span>
        <Input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <NativeSelect
          label="Format"
          value={format}
          onChange={(e) => setFormat(e.target.value as "t20" | "odi")}
          options={[
            { value: "t20", label: "T20" },
            { value: "odi", label: "One day (50 overs)" },
          ]}
        />
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">First match</span>
          <Input type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm text-muted-foreground">Teams ({picked.length})</legend>
        <div className="flex flex-wrap gap-2">
          {teams.data?.map((t) => {
            const on = picked.includes(t.id);
            return (
              <Button
                type="button"
                key={t.id}
                size="sm"
                variant={on ? "default" : "secondary"}
                aria-pressed={on}
                onClick={() =>
                  setPicked(on ? picked.filter((id) => id !== t.id) : [...picked, t.id])
                }
              >
                {t.name}
              </Button>
            );
          })}
        </div>
      </fieldset>
      <Button type="submit" disabled={create.isPending}>
        {create.isPending ? "Creating…" : "Create with fixtures"}
      </Button>
    </form>
  );
}

function TournamentsPage() {
  const queryClient = useQueryClient();
  const tournaments = useQuery(tournamentListQuery);
  const { data: profile } = useQuery(profileQuery);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const active =
    tournaments.data?.find((t) => t.id === selected) ?? tournaments.data?.[0] ?? undefined;
  const remove = useMutation({
    mutationFn: deleteTournament,
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tournaments"] });
      await queryClient.invalidateQueries({ queryKey: ["matches"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const names = Object.fromEntries(
    (active?.tournament_teams ?? []).map((t) => [t.team_id, t.teams?.name ?? "Team"]),
  );
  const table = active ? standings(Object.keys(names), active.matches) : [];
  const fixtures = [...(active?.matches ?? [])].sort((a, b) =>
    a.scheduled_at.localeCompare(b.scheduled_at),
  );

  return (
    <AppShell
      title="Tournaments"
      subtitle="Round-robin fixtures and a points table from your scored matches."
      actions={
        <Button size="sm" onClick={() => setAdding(!adding)}>
          {adding ? "Close" : "Create tournament"}
        </Button>
      }
    >
      {adding ? (
        <CreateForm
          onDone={(id) => {
            setSelected(id);
            setAdding(false);
          }}
        />
      ) : null}
      <SectionState query={tournaments} empty={false} />
      {tournaments.data?.length === 0 ? (
        <p className="text-sm text-muted-foreground">No tournaments yet.</p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {tournaments.data?.map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={active?.id === t.id ? "default" : "secondary"}
            aria-pressed={active?.id === t.id}
            onClick={() => setSelected(t.id)}
          >
            {t.name}
          </Button>
        ))}
      </div>

      {active ? (
        <>
          <section className="panel mt-4 overflow-x-auto p-4">
            <h2 className="font-display text-lg font-semibold">Points table</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Team</TableHead>
                  {["P", "W", "L", "Pts", "NRR"].map((h) => (
                    <TableHead key={h} className="text-right">
                      {h}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.map((r) => (
                  <TableRow key={r.teamId}>
                    <TableCell className="font-semibold">{names[r.teamId]}</TableCell>
                    <TableCell className="text-right">{r.played}</TableCell>
                    <TableCell className="text-right">{r.won}</TableCell>
                    <TableCell className="text-right">{r.lost}</TableCell>
                    <TableCell className="text-right font-bold">{r.points}</TableCell>
                    <TableCell className="text-right">{r.nrr.toFixed(3)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <section className="panel mt-4 p-4">
            <h2 className="font-display text-lg font-semibold">Fixtures</h2>
            <ul className="divide-y divide-border/60">
              {fixtures.map((m) => (
                <li key={m.id}>
                  <Link
                    to="/matches/$matchId"
                    params={{ matchId: m.id }}
                    className="block py-3 text-sm hover:text-primary"
                  >
                    <p className="font-semibold">
                      {names[m.home_team_id]} v {names[m.away_team_id]}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(m.scheduled_at).toLocaleDateString()} ·{" "}
                      {m.result_text ?? (m.status === "live" ? "Live" : "Scheduled")}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {active.created_by === profile?.id ? (
            <Button
              className="mt-4"
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(`Delete "${active.name}" and all its matches?`))
                  remove.mutate(active.id);
              }}
            >
              Delete tournament
            </Button>
          ) : null}
        </>
      ) : null}
    </AppShell>
  );
}
