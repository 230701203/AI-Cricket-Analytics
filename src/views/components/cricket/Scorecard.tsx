import { useQuery } from "@tanstack/react-query";
import { SectionState } from "@/views/components/cricket/Analytics";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/views/components/ui/table";
import { ballsQuery, playerNamesQuery, type InningsRow } from "@/models/matchRepository";
import { scorecard } from "@/services/scoring";
import { oversFromBalls } from "@/services/cricket";

export function Scorecard({ innings, team }: { innings: InningsRow; team: string }) {
  const balls = useQuery(ballsQuery(innings.id));
  const card = scorecard(balls.data ?? []);
  const ids = [...new Set([...card.batting, ...card.bowling].map((r) => r.id))].sort();
  const names = useQuery(playerNamesQuery(ids));
  const name = (id: string) => names.data?.[id] ?? "…";

  return (
    <section className="panel mt-4 p-4">
      <h2 className="font-display text-lg font-semibold">
        {team} {innings.runs}/{innings.wickets}{" "}
        <span className="text-sm text-muted-foreground">
          ({oversFromBalls(innings.balls)} overs, {innings.extras} extras)
        </span>
      </h2>
      <SectionState query={balls} empty={false} />
      {card.batting.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Batter</TableHead>
              {["R", "B", "4s", "6s"].map((h) => (
                <TableHead key={h} className="text-right">
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {card.batting.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <div className="font-medium">{name(r.id)}</div>
                  <div className="text-xs text-muted-foreground">{r.out ?? "not out"}</div>
                </TableCell>
                <TableCell className="text-right font-bold">{r.runs}</TableCell>
                <TableCell className="text-right">{r.balls}</TableCell>
                <TableCell className="text-right">{r.fours}</TableCell>
                <TableCell className="text-right">{r.sixes}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
      {card.bowling.length > 0 ? (
        <Table className="mt-3">
          <TableHeader>
            <TableRow>
              <TableHead>Bowler</TableHead>
              {["O", "R", "W"].map((h) => (
                <TableHead key={h} className="text-right">
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {card.bowling.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{name(r.id)}</TableCell>
                <TableCell className="text-right">{oversFromBalls(r.balls)}</TableCell>
                <TableCell className="text-right">{r.runs}</TableCell>
                <TableCell className="text-right font-bold">{r.wickets}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </section>
  );
}
