import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { MatchSummary } from "@/views/components/cricket/MatchSummary";
import { Scorecard } from "@/views/components/cricket/Scorecard";
import { Scorer } from "@/views/components/cricket/Scorer";
import { Button } from "@/views/components/ui/button";
import {
  deleteMatch,
  matchDetailQuery,
  startInnings,
  updateMatch,
  type MatchDetail,
} from "@/models/matchRepository";
import { profileQuery } from "@/models/data";

export const Route = createFileRoute("/_authenticated/matches/$matchId")({
  head: () => ({ meta: [{ title: "Match — CrickIQ" }] }),
  component: MatchPage,
});

/** Toss before the first innings, then a button for each following innings. */
function NextInnings({ match }: { match: MatchDetail }) {
  const queryClient = useQueryClient();
  const [toss, setToss] = useState(match.home_team_id);
  const [decision, setDecision] = useState<"bat" | "bowl">("bat");
  const [next, setNext] = useState("");
  const previous = [...match.innings].sort((a, b) => a.number - b.number).at(-1);
  const teams = [
    { value: match.home_team_id, label: match.home?.name ?? "Home" },
    { value: match.away_team_id, label: match.away?.name ?? "Away" },
  ];
  const other = (id: string) =>
    id === match.home_team_id ? match.away_team_id : match.home_team_id;
  // In a Test the side to bat third can change (follow-on), so it can be chosen.
  const batting = previous
    ? next || other(previous.batting_team_id)
    : decision === "bat"
      ? toss
      : other(toss);

  const start = useMutation({
    mutationFn: async () => {
      await startInnings({
        match_id: match.id,
        number: (previous?.number ?? 0) + 1,
        batting_team_id: batting,
        bowling_team_id: other(batting),
      });
      await updateMatch(match.id, {
        status: "live",
        ...(previous ? {} : { toss_winner_id: toss, toss_decision: decision }),
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["matches"] }),
    onError: (e) => toast.error(e.message),
  });

  return (
    <section className="panel mt-4 space-y-3 p-4">
      {!previous ? (
        <div className="grid grid-cols-2 gap-3">
          <NativeSelect
            label="Toss won by"
            value={toss}
            onChange={(e) => setToss(e.target.value)}
            options={teams}
          />
          <NativeSelect
            label="Chose to"
            value={decision}
            onChange={(e) => setDecision(e.target.value as "bat" | "bowl")}
            options={[
              { value: "bat", label: "Bat" },
              { value: "bowl", label: "Bowl" },
            ]}
          />
        </div>
      ) : match.format === "test" ? (
        <NativeSelect
          label="Batting next"
          value={batting}
          onChange={(e) => setNext(e.target.value)}
          options={teams}
        />
      ) : null}
      <Button disabled={start.isPending} onClick={() => start.mutate()}>
        {previous ? "Start next innings" : "Start match"}
      </Button>
    </section>
  );
}

function MatchPage() {
  const { matchId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery(matchDetailQuery(matchId));
  const { data: profile } = useQuery(profileQuery);
  const match = query.data;
  const innings = [...(match?.innings ?? [])].sort((a, b) => a.number - b.number);
  const open = innings.find((i) => !i.is_complete);
  // Only the person who created a match can score or change it (also enforced by the database).
  const owner = Boolean(match && match.source === "manual" && match.created_by === profile?.id);
  const done = match?.status === "completed" || match?.status === "abandoned";

  const change = useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["matches"] }),
    onError: (e) => toast.error(e.message),
  });
  const teamName = (id: string) =>
    (id === match?.home_team_id ? match?.home?.name : match?.away?.name) ?? "Team";

  return (
    <AppShell
      title={match ? `${match.home?.name} v ${match.away?.name}` : "Match"}
      subtitle={
        match
          ? [new Date(match.scheduled_at).toLocaleString(), match.venue?.name]
              .filter(Boolean)
              .join(" · ")
          : ""
      }
      actions={
        <Button asChild variant="outline" size="sm">
          <Link to="/matches">Back</Link>
        </Button>
      }
    >
      <SectionState query={query} empty={false} />
      {query.data === null ? <p className="text-sm">This match could not be found.</p> : null}
      {match?.result_text ? (
        <p className="panel p-4 font-semibold text-primary">{match.result_text}</p>
      ) : null}

      {match && match.status === "completed" && match.innings.length > 0 ? (
        <MatchSummary key={match.id} match={match} />
      ) : null}

      {match && owner && !done ? (
        open ? (
          <Scorer key={open.id} match={match} innings={open} />
        ) : innings.length < (match.format === "test" ? 4 : 2) ? (
          <NextInnings match={match} />
        ) : null
      ) : null}

      {match
        ? innings.map((i) => (
            <Scorecard key={i.id} innings={i} team={teamName(i.batting_team_id)} />
          ))
        : null}

      {match && owner ? (
        <div className="mt-6 flex flex-wrap gap-2">
          {match.format === "test" && !done && innings.length > 1 ? (
            <Button
              variant="secondary"
              onClick={() => {
                if (!window.confirm("End the match as a draw?")) return;
                change.mutate(() =>
                  updateMatch(match.id, { status: "completed", result_text: "Match drawn" }),
                );
              }}
            >
              End as draw
            </Button>
          ) : null}
          <Button
            variant="destructive"
            disabled={change.isPending}
            onClick={() => {
              if (!window.confirm("Delete this match and its scorecard?")) return;
              change.mutate(async () => {
                await deleteMatch(match.id);
                await navigate({ to: "/matches" });
              });
            }}
          >
            Delete match
          </Button>
        </div>
      ) : null}
    </AppShell>
  );
}
