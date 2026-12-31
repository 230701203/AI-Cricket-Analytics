import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { AiAnalysis, useAiAnalysis } from "@/views/components/cricket/AiAnalysis";
import { SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { Button } from "@/views/components/ui/button";
import { Input } from "@/views/components/ui/input";
import {
  addLots,
  auctionsQuery,
  createAuction,
  deleteAuction,
  lotsQuery,
  removeLot,
  setSale,
} from "@/models/auctionRepository";
import { candidatesQuery } from "@/models/selectionRepository";
import { trackedTeamsQuery } from "@/models/teamRepository";
import { bidProblem, squadSummary, SQUAD_LIMIT, valuation } from "@/services/auction";

export const Route = createFileRoute("/_authenticated/auction")({
  head: () => ({ meta: [{ title: "Practice Auction — CrickIQ" }] }),
  component: AuctionPage,
});

function AuctionPage() {
  const queryClient = useQueryClient();
  const auctions = useQuery(auctionsQuery);
  const [picked, setPicked] = useState("");
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("100");
  const auction = auctions.data?.find((a) => a.id === picked) ?? auctions.data?.[0];

  const action = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["auction"] }),
    onError: (e) => toast.error(e.message),
  });

  function create(e: FormEvent) {
    e.preventDefault();
    const amount = Number(budget);
    if (!name.trim() || !(amount > 0)) return void toast.error("Enter a name and a budget");
    action.mutate(async () => {
      setPicked(await createAuction({ name: name.trim(), budget: amount }));
      setName("");
    });
  }

  return (
    <AppShell
      title="Practice Auction"
      subtitle="Build a squad within a budget from international players."
    >
      <form onSubmit={create} className="panel grid grid-cols-[1fr_6rem] gap-2 p-4">
        <Input
          aria-label="Auction name"
          placeholder="New auction name"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          aria-label="Budget in crore"
          type="number"
          min={1}
          max={1000}
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
        />
        <Button type="submit" className="col-span-2" disabled={action.isPending}>
          Create auction
        </Button>
      </form>
      <SectionState query={auctions} empty={false} />

      {auction ? (
        <>
          <div className="mt-4 flex items-end gap-2">
            <div className="flex-1">
              <NativeSelect
                label="Auction"
                value={auction.id}
                onChange={(e) => setPicked(e.target.value)}
                options={auctions.data!.map((a) => ({
                  value: a.id,
                  label: `${a.name} (${a.budget} Cr)`,
                }))}
              />
            </div>
            <Button
              variant="ghost"
              onClick={() => {
                if (window.confirm(`Delete "${auction.name}"?`))
                  action.mutate(() => deleteAuction(auction.id));
              }}
            >
              Delete
            </Button>
          </div>
          <Room key={auction.id} auctionId={auction.id} budget={auction.budget} />
        </>
      ) : null}
    </AppShell>
  );
}

function Room({ auctionId, budget }: { auctionId: string; budget: number }) {
  const queryClient = useQueryClient();
  const teams = useQuery(trackedTeamsQuery);
  const lots = useQuery(lotsQuery(auctionId));
  const squads = useQueries({
    queries: (teams.data ?? []).map((t) => candidatesQuery(t.id, "t20")),
  });
  const [player, setPlayer] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const analysis = useAiAnalysis("auction");

  const action = useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["auction", "lots", auctionId] }),
    onError: (e) => toast.error(e.message),
  });

  // Anyone who has played a T20I in the last year, best first.
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 1);
  const market = squads
    .flatMap((s) => s.data ?? [])
    .filter((c) => new Date(c.lastPlayed) >= cutoff)
    .map((c) => ({ ...c, ...valuation(c) }))
    .sort((a, b) => b.value - a.value);
  const marketError = squads.find((s) => s.error)?.error;
  const inPool = new Set(lots.data?.map((l) => l.player_id));
  const free = market.filter((p) => !inPool.has(p.id));

  const rows = (lots.data ?? []).map((l) => ({ ...l, role: l.players?.role ?? null }));
  const summary = squadSummary(rows, budget);
  const bought = rows.filter((l) => l.is_bought);
  const unsold = rows.filter((l) => !l.is_bought);

  const add = (list: typeof market) =>
    action.mutate(() =>
      addLots(
        list.map((p) => ({
          auction_id: auctionId,
          player_id: p.id,
          base_price: 0.5,
          predicted_value: p.value,
          valuation_factors: { batting: p.batting, bowling: p.bowling },
        })),
      ),
    );

  function buy(lot: (typeof rows)[number]) {
    const price = Number(prices[lot.id] ?? lot.predicted_value ?? lot.base_price);
    const problem = bidProblem(price, lot.base_price, summary.remaining, summary.count);
    if (problem) return void toast.error(problem);
    action.mutate(() => setSale({ id: lot.id, price }));
  }

  return (
    <>
      <section className="panel mt-4 grid grid-cols-3 gap-2 p-4 text-center">
        {[
          ["Spent", `${summary.spent} Cr`],
          ["Left", `${summary.remaining} Cr`],
          ["Squad", `${summary.count}/${SQUAD_LIMIT}`],
        ].map(([label, value]) => (
          <div key={label}>
            <div className="text-lg font-bold">{value}</div>
            <div className="text-xs text-muted-foreground">{label}</div>
          </div>
        ))}
        <p className="col-span-3 text-xs text-muted-foreground">
          {summary.roles.batter} batters · {summary.roles.bowler} bowlers ·{" "}
          {summary.roles["all-rounder"]} all-rounders · {summary.roles.wicketkeeper} keepers
        </p>
      </section>

      <section className="panel mt-4 space-y-3 p-4">
        <h2 className="font-display text-lg font-semibold">Add players to the pool</h2>
        {marketError ? (
          <p role="alert" className="text-sm text-destructive">
            {marketError.message}
          </p>
        ) : null}
        <Button
          disabled={free.length === 0 || action.isPending}
          onClick={() => add(free.slice(0, 30))}
        >
          Add the top {Math.min(30, free.length)}
        </Button>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <NativeSelect
              label="Or one player"
              value={player}
              onChange={(e) => setPlayer(e.target.value)}
              options={[
                { value: "", label: "Choose a player" },
                ...free.map((p) => ({ value: p.id, label: `${p.name} (${p.value} Cr)` })),
              ]}
            />
          </div>
          <Button
            variant="secondary"
            disabled={!player || action.isPending}
            onClick={() => {
              add(free.filter((p) => p.id === player));
              setPlayer("");
            }}
          >
            Add
          </Button>
        </div>
      </section>

      <SectionState query={lots} empty={false} />
      {(
        [
          ["Your squad", bought],
          ["Available", unsold],
        ] as const
      ).map(([title, list]) => (
        <section key={title} className="panel mt-4 p-4">
          <h2 className="font-display text-lg font-semibold">
            {title} ({list.length})
          </h2>
          {list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No players yet.</p>
          ) : null}
          <ul className="divide-y divide-border/60">
            {list.map((l) => (
              <li key={l.id} className="space-y-2 py-3 text-sm">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="font-semibold">{l.players?.full_name}</p>
                    <p className="text-xs capitalize text-muted-foreground">
                      {l.role} · guide {l.predicted_value} Cr
                    </p>
                  </div>
                  {l.is_bought ? <p className="font-bold">{l.sold_price} Cr</p> : null}
                </div>
                <div className="flex gap-2">
                  {l.is_bought ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={action.isPending}
                      onClick={() => action.mutate(() => setSale({ id: l.id, price: null }))}
                    >
                      Release
                    </Button>
                  ) : (
                    <>
                      <Input
                        aria-label={`Price for ${l.players?.full_name}`}
                        type="number"
                        step={0.25}
                        min={l.base_price}
                        className="w-24"
                        value={prices[l.id] ?? String(l.predicted_value ?? l.base_price)}
                        onChange={(e) => setPrices({ ...prices, [l.id]: e.target.value })}
                      />
                      <Button size="sm" disabled={action.isPending} onClick={() => buy(l)}>
                        Buy
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={action.isPending}
                        onClick={() => action.mutate(() => removeLot(l.id))}
                      >
                        Remove
                      </Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="mt-3 text-xs text-muted-foreground">
        Guide prices are a rule of thumb from T20I figures, not real market values.
      </p>

      <AiAnalysis
        analysis={analysis}
        data={
          unsold.length > 0
            ? {
                budgetCrore: budget,
                ...summary,
                squad: bought.map((l) => ({
                  name: l.players?.full_name,
                  role: l.role,
                  price: l.sold_price,
                })),
                available: unsold.slice(0, 40).map((l) => ({
                  name: l.players?.full_name,
                  role: l.role,
                  guidePrice: l.predicted_value,
                  ratings: l.valuation_factors,
                })),
              }
            : null
        }
      />
    </>
  );
}
