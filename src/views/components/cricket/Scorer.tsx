import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { SectionState } from "@/views/components/cricket/Analytics";
import { Button } from "@/views/components/ui/button";
import {
  addBall,
  ballsQuery,
  deleteBall,
  matchPlayersQuery,
  matchSquadsQuery,
  setInningsComplete,
  updateMatch,
  type InningsRow,
  type MatchDetail,
} from "@/models/matchRepository";
import {
  creaseState,
  delivery,
  inningsOver,
  matchResult,
  target,
  totals,
  WICKET_KINDS,
  type ExtraKind,
} from "@/services/scoring";
import { oversFromBalls } from "@/services/cricket";

const EXTRAS: { value: ExtraKind; label: string }[] = [
  { value: "none", label: "No extra" },
  { value: "wide", label: "Wide" },
  { value: "no-ball", label: "No-ball" },
  { value: "bye", label: "Bye" },
  { value: "leg-bye", label: "Leg bye" },
];

/** Ball-by-ball controls for the innings in progress. */
export function Scorer({ match, innings }: { match: MatchDetail; innings: InningsRow }) {
  const queryClient = useQueryClient();
  const balls = useQuery(ballsQuery(innings.id));
  const players = useQuery(matchPlayersQuery([match.home_team_id, match.away_team_id]));
  const squads = useQuery(matchSquadsQuery(match.id));
  const [picked, setPicked] = useState({ striker: "", nonStriker: "", bowler: "" });
  const [extra, setExtra] = useState<ExtraKind>("none");
  const [wicket, setWicket] = useState("");
  const [outEnd, setOutEnd] = useState("striker");
  const [fielder, setFielder] = useState("");

  const log = balls.data ?? [];
  const state = creaseState(log);
  const striker = state.striker ?? picked.striker;
  const nonStriker = state.nonStriker ?? picked.nonStriker;
  const bowler = state.bowler ?? picked.bowler;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["matches"] });
  const action = useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    onSettled: refresh,
    onError: (e) => toast.error(e.message),
  });

  const chase = target(match.innings, innings, match.format);
  const live = totals(log);
  const finished = inningsOver({ ...innings, ...live }, match.overs, chase);

  const side = (teamId: string) => {
    const xi = new Set(
      (squads.data ?? []).filter((s) => s.team_id === teamId).map((s) => s.player_id),
    );
    return (players.data ?? []).filter(
      (p) => p.team_id === teamId && (xi.size === 0 || xi.has(p.id)),
    );
  };
  const batting = side(innings.batting_team_id);
  const bowling = side(innings.bowling_team_id);
  const dismissed = new Set(log.map((b) => b.dismissed_player_id));
  const options = (list: typeof batting, prompt: string) => [
    { value: "", label: prompt },
    ...list.map((p) => ({ value: p.id, label: p.full_name })),
  ];
  const name = (id: string) => players.data?.find((p) => p.id === id)?.full_name ?? "Choose";

  function score(runs: number) {
    if (!striker || !nonStriker || !bowler)
      return void toast.error("Choose both batters and a bowler");
    if (striker === nonStriker) return void toast.error("The two batters must be different");
    const out = wicket
      ? wicket === "run out" && outEnd === "nonStriker"
        ? nonStriker
        : striker
      : null;
    action.mutate(async () => {
      await addBall({
        innings_id: innings.id,
        over_number: state.over,
        ball_number: state.ball,
        batter_id: striker,
        non_striker_id: nonStriker,
        bowler_id: bowler,
        ...delivery(extra, runs),
        is_wicket: Boolean(wicket),
        wicket_type: wicket || null,
        dismissed_player_id: out,
        fielder_id: ["caught", "run out", "stumped"].includes(wicket) ? fielder || null : null,
      });
      setPicked({ striker: "", nonStriker: "", bowler: "" });
      setExtra("none");
      setWicket("");
      setFielder("");
    });
  }

  function endInnings() {
    action.mutate(async () => {
      await setInningsComplete(innings.id, true);
      const all = match.innings.map((i) =>
        i.id === innings.id ? { ...i, ...live, is_complete: true } : i,
      );
      const chaseWon = chase !== null && live.runs >= chase;
      // Limited-overs matches end after the second innings; a Test after the fourth or a chase.
      if (innings.number === (match.format === "test" ? 4 : 2) || chaseWon) {
        const result = matchResult(all, match.format, {
          [match.home_team_id]: match.home?.name ?? "Home",
          [match.away_team_id]: match.away?.name ?? "Away",
        });
        await updateMatch(match.id, {
          status: "completed",
          winner_team_id: result.winnerId,
          result_text: result.text,
        });
      }
    });
  }

  return (
    <section className="panel mt-4 space-y-4 p-4">
      <div>
        <p className="text-3xl font-bold">
          {live.runs}/{live.wickets}{" "}
          <span className="text-base text-muted-foreground">
            ({oversFromBalls(live.balls)}
            {match.overs ? ` of ${match.overs}` : ""} overs)
          </span>
        </p>
        {chase !== null ? (
          <p className="text-sm text-primary">
            Target {chase} · {Math.max(chase - live.runs, 0)} more needed
          </p>
        ) : null}
      </div>
      <SectionState query={balls} empty={false} />
      <SectionState query={players} empty={players.data?.length === 0} />

      {!finished ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {(["striker", "nonStriker"] as const).map((end) => {
              const current = end === "striker" ? striker : nonStriker;
              const label = end === "striker" ? "Striker" : "Non-striker";
              return state[end] ? (
                <p key={end} className="text-sm">
                  <span className="block text-muted-foreground">{label}</span>
                  <strong>{name(current)}</strong>
                </p>
              ) : (
                <NativeSelect
                  key={end}
                  label={label}
                  value={current}
                  onChange={(e) => setPicked({ ...picked, [end]: e.target.value })}
                  options={options(
                    batting.filter(
                      (p) =>
                        !dismissed.has(p.id) && p.id !== state.striker && p.id !== state.nonStriker,
                    ),
                    "Choose batter",
                  )}
                />
              );
            })}
            <NativeSelect
              label="Bowler"
              value={bowler}
              disabled={Boolean(state.bowler)}
              onChange={(e) => setPicked({ ...picked, bowler: e.target.value })}
              options={options(
                bowling.filter((p) => p.id !== state.lastBowler),
                "Choose bowler",
              )}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <NativeSelect
              label="Extra"
              value={extra}
              onChange={(e) => setExtra(e.target.value as ExtraKind)}
              options={EXTRAS}
            />
            <NativeSelect
              label="Wicket"
              value={wicket}
              onChange={(e) => setWicket(e.target.value)}
              options={[
                { value: "", label: "No wicket" },
                ...WICKET_KINDS.map((k) => ({ value: k, label: k })),
              ]}
            />
            {wicket === "run out" ? (
              <NativeSelect
                label="Who is out"
                value={outEnd}
                onChange={(e) => setOutEnd(e.target.value)}
                options={[
                  { value: "striker", label: name(striker) },
                  { value: "nonStriker", label: name(nonStriker) },
                ]}
              />
            ) : null}
            {["caught", "run out", "stumped"].includes(wicket) ? (
              <NativeSelect
                label="Fielder"
                value={fielder}
                onChange={(e) => setFielder(e.target.value)}
                options={options(bowling, "Not recorded")}
              />
            ) : null}
          </div>

          <div>
            <p className="mb-2 text-sm text-muted-foreground">
              Tap the runs to record the ball
              {extra === "wide" ? " (runs on top of the wide)" : ""}
            </p>
            <div className="grid grid-cols-7 gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6].map((runs) => (
                <Button
                  key={runs}
                  className="h-12 text-lg font-bold"
                  variant={runs === 4 || runs === 6 ? "default" : "secondary"}
                  disabled={action.isPending || balls.isFetching}
                  onClick={() => score(runs)}
                >
                  {runs}
                </Button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <p className="text-sm">This innings is over.</p>
      )}

      <div className="flex justify-between gap-2">
        <Button
          variant="ghost"
          disabled={log.length === 0 || action.isPending || balls.isFetching}
          onClick={() => action.mutate(() => deleteBall(log.at(-1)!.id))}
        >
          Undo last ball
        </Button>
        <Button
          variant={finished ? "default" : "secondary"}
          disabled={action.isPending || balls.isFetching}
          onClick={() => {
            if (finished || window.confirm("End this innings now?")) endInnings();
          }}
        >
          End innings
        </Button>
      </div>
    </section>
  );
}
