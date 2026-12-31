import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { liveMatchesQuery } from "@/models/liveRepository";
import { isStale, matchState } from "@/services/live";
import { SectionState } from "@/views/components/cricket/Analytics";
import { AppShell } from "@/views/components/layout/AppShell";
import { Badge } from "@/views/components/ui/badge";
import { Button } from "@/views/components/ui/button";

export const Route = createFileRoute("/_authenticated/live")({
  head: () => ({ meta: [{ title: "Live Scores — CrickIQ" }] }),
  component: LivePage,
});

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function LivePage() {
  const query = useQuery(liveMatchesQuery);
  const { data } = query;
  const stale = isStale(data?.fetchedAt ?? null);

  return (
    <AppShell
      title="Live scores"
      subtitle="Internationals of India, Australia, England, Pakistan and New Zealand"
      actions={
        <Button
          size="sm"
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Refresh
        </Button>
      }
    >
      <SectionState query={query} empty={false} />
      {data ? (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {data?.fetchedAt
              ? `Last updated ${when(data.fetchedAt)}. Scores are fetched at most every 30 minutes, so they can be behind.`
              : "No scores have been fetched yet."}
          </p>
          {data?.error ? (
            <p role="alert" className="mb-4 text-sm text-destructive">
              {data.error} {stale ? "The scores below are old." : ""}
            </p>
          ) : null}
          {data?.fetchedAt && !data.matches.length ? (
            <p className="text-sm">No current matches for these five teams.</p>
          ) : null}
          <div className="grid gap-4 md:grid-cols-2">
            {data?.matches.map((m) => (
              <article key={m.id} className="rounded-lg border border-border bg-card p-4">
                <div className="mb-2 flex gap-2">
                  <Badge variant="secondary">{m.format.toUpperCase()}</Badge>
                  <Badge variant="outline">{matchState(m, stale)}</Badge>
                </div>
                <h2 className="font-medium">{m.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {[m.venue, m.startsAt && when(m.startsAt)].filter(Boolean).join(" · ")}
                </p>
                <ul className="mt-3 space-y-1 text-sm">
                  {m.scores.map((s) => (
                    <li key={s.inning} className="flex justify-between gap-3">
                      <span>{s.inning}</span>
                      <span className="whitespace-nowrap font-semibold">
                        {s.runs}/{s.wickets} ({s.overs})
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm">{m.status}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 text-xs text-muted-foreground">Data from CricketData.org</p>
        </>
      ) : null}
    </AppShell>
  );
}
