import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/views/components/ui/button";
import { createSummary, summaryQuery } from "@/models/coachRepository";
import { ballsQuery, playerNamesQuery, type MatchDetail } from "@/models/matchRepository";
import { scorecard } from "@/services/scoring";
import { oversFromBalls } from "@/services/cricket";

/** Writes, stores and shows a Gemini summary of a finished match. */
export function MatchSummary({ match }: { match: MatchDetail }) {
  const queryClient = useQueryClient();
  const saved = useQuery(summaryQuery(match.id));

  const create = useMutation({
    mutationFn: async () => {
      const innings = [];
      for (const inn of [...match.innings].sort((a, b) => a.number - b.number)) {
        const card = scorecard(await queryClient.fetchQuery(ballsQuery(inn.id)));
        const batting = [...card.batting].sort((a, b) => b.runs - a.runs).slice(0, 4);
        const bowling = [...card.bowling]
          .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)
          .slice(0, 4);
        const names = await queryClient.fetchQuery(
          playerNamesQuery([...batting, ...bowling].map((r) => r.id)),
        );
        innings.push({
          battingTeam:
            inn.batting_team_id === match.home_team_id ? match.home?.name : match.away?.name,
          score: `${inn.runs}/${inn.wickets} in ${oversFromBalls(inn.balls)} overs`,
          extras: inn.extras,
          topBatters: batting.map((r) => ({ ...r, id: undefined, name: names[r.id] })),
          topBowlers: bowling.map((r) => ({
            name: names[r.id],
            overs: oversFromBalls(r.balls),
            runs: r.runs,
            wickets: r.wickets,
          })),
        });
      }
      await createSummary({
        matchId: match.id,
        data: {
          teams: [match.home?.name, match.away?.name],
          format: match.format,
          date: match.scheduled_at.slice(0, 10),
          ground: match.venue?.name,
          result: match.result_text,
          innings,
        },
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coach", "summary", match.id] }),
  });

  const error = create.error ?? saved.error;
  return (
    <section className="panel mt-4 space-y-3 p-4 text-sm">
      <h2 className="font-display text-lg font-semibold">Match summary</h2>
      {saved.data ? (
        <>
          <p className="whitespace-pre-wrap">{saved.data.content}</p>
          <p className="text-xs text-muted-foreground">
            Written by Gemini from the scorecard. Check it before sharing.
          </p>
        </>
      ) : null}
      {error ? (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      ) : null}
      <Button disabled={create.isPending || saved.isLoading} onClick={() => create.mutate()}>
        {create.isPending ? "Writing…" : saved.data ? "Write again" : "Summarise with Gemini"}
      </Button>
    </section>
  );
}
