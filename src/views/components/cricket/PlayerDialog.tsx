import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/views/components/ui/dialog";
import {
  FORMAT_LABELS,
  phaseStatsQuery,
  type Format,
  type SquadPlayer,
} from "@/models/teamRepository";
import { fmt } from "@/services/cricket";

const PHASES = ["powerplay", "middle", "death"];

export function PlayerDialog({
  player,
  onClose,
}: {
  player: SquadPlayer | null;
  onClose: () => void;
}) {
  const phases = useQuery({ ...phaseStatsQuery(player?.id ?? ""), enabled: Boolean(player) });

  return (
    <Dialog open={Boolean(player)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        {player ? (
          <>
            <DialogHeader>
              <DialogTitle>{player.name}</DialogTitle>
              <DialogDescription className="capitalize">
                {player.role ?? "Role unknown"}
                {player.lastPlayed
                  ? ` · last match ${new Date(player.lastPlayed).toLocaleDateString()}`
                  : ""}
              </DialogDescription>
            </DialogHeader>

            {(Object.keys(FORMAT_LABELS) as Format[]).map((format) => {
              const s = player.stats[format];
              if (!s) return null;
              const byPhase = PHASES.map((phase) =>
                phases.data?.find((p) => p.format === format && p.phase === phase),
              ).filter((p) => p !== undefined);
              return (
                <section key={format} className="rounded-lg bg-secondary/50 p-3 text-sm">
                  <h3 className="font-semibold text-primary">
                    {FORMAT_LABELS[format]} · {s.matches} matches
                  </h3>
                  <p>
                    Batting: {s.runs} runs, average {fmt(s.batting_avg)}, strike rate{" "}
                    {fmt(s.strike_rate)}, best {s.high_score}, {s.fifties} fifties, {s.hundreds}{" "}
                    hundreds
                  </p>
                  <p>
                    Bowling: {s.wickets} wickets, economy {fmt(s.economy)}, average{" "}
                    {fmt(s.bowling_avg)}, best {s.best_bowling}
                  </p>
                  <p>Catches: {s.catches}</p>
                  {byPhase.length > 0 ? (
                    <p className="text-muted-foreground">
                      Strike rate by phase:{" "}
                      {byPhase.map((p) => `${p.phase} ${fmt(p.strike_rate, 0)}`).join(", ")}
                    </p>
                  ) : null}
                </section>
              );
            })}
            {phases.error ? (
              <p role="alert" className="text-sm text-destructive">
                Could not load phase figures.
              </p>
            ) : null}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
