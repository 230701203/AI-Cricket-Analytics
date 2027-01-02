import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  CalendarDays,
  Target,
  Trophy,
  Users,
  Bot,
  Swords,
  BarChart3,
  UserRound,
} from "lucide-react";

import { AppShell } from "@/views/components/layout/AppShell";
import { StatCard } from "@/views/components/cricket/StatCard";
import {
  FormatTabs,
  RankTable,
  SectionState,
  SimpleBars,
} from "@/views/components/cricket/Analytics";
import { profileQuery } from "@/models/data";
import { leadersQuery, overviewQuery, recentResultsQuery } from "@/models/analyticsRepository";
import type { Format } from "@/models/teamRepository";

const XI = { to: "/selection", icon: Target, label: "Pick a Playing XI", hint: "Rated on form" };
const SCORE = { to: "/matches", icon: CalendarDays, label: "Score a match", hint: "Ball by ball" };
const STUDY = { to: "/opponent", icon: Swords, label: "Study an opponent", hint: "Head to head" };
const COACH = {
  to: "/assistant",
  icon: Bot,
  label: "Ask the AI coach",
  hint: "Tactics and drills",
};
const MINE = { to: "/my-game", icon: UserRound, label: "My game", hint: "Ask your coach" };
const SQUADS = { to: "/teams", icon: Users, label: "Browse players", hint: "Records and form" };
const STATS = {
  to: "/analytics",
  icon: BarChart3,
  label: "See the leaders",
  hint: "Runs, wickets",
};

/** The four shortcuts that suit each kind of account. */
const quickFor = (role?: string) =>
  role === "guest"
    ? [MINE, SQUADS, STATS, XI]
    : role === "player"
      ? [MINE, SCORE, SQUADS, STATS]
      : [XI, SCORE, STUDY, COACH];

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — CrickIQ" },
      { name: "description", content: "Recent international results and leading players." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const [format, setFormat] = useState<Format>("t20");
  const { data: profile } = useQuery(profileQuery);
  const overview = useQuery(overviewQuery);
  const results = useQuery(recentResultsQuery(format));
  const runs = useQuery(leadersQuery(format, "runs", null));
  const wickets = useQuery(leadersQuery(format, "wickets", null));
  const bars = (rows: typeof runs.data, key: "runs" | "wickets") =>
    (rows ?? []).slice(0, 5).map((r) => ({
      name: r.full_name?.split(" ").slice(-1)[0] ?? "",
      [key]: r[key] ?? 0,
    }));

  return (
    <AppShell
      title={`Welcome back, ${profile?.full_name?.split(" ")[0] ?? ""}`}
      subtitle="India, Australia, England, Pakistan and New Zealand over the last three years."
    >
      <nav aria-label="Quick actions" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {quickFor(profile?.role).map((q) => (
          <Link key={q.to} to={q.to} className="panel flex flex-col gap-2 p-4 hover:border-primary">
            <q.icon className="size-6 text-primary" />
            <span className="font-semibold leading-tight">{q.label}</span>
            <span className="text-xs text-muted-foreground">{q.hint}</span>
          </Link>
        ))}
      </nav>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Matches" value={overview.data?.matches ?? "-"} icon={Trophy} />
        <StatCard label="Players" value={overview.data?.players ?? "-"} icon={Users} />
        <StatCard
          label="Latest match"
          value={
            overview.data?.latest
              ? new Date(overview.data.latest).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                })
              : "-"
          }
          hint="Newest match imported"
          icon={CalendarDays}
        />
        <StatCard label="Teams followed" value={5} icon={Target} />
      </div>
      <SectionState query={overview} empty={false} />

      <div className="mt-6">
        <FormatTabs value={format} onChange={setFormat} />
      </div>

      <section className="panel mt-4 p-4">
        <h2 className="font-display text-lg font-semibold">Recent results</h2>
        <SectionState query={results} empty={results.data?.length === 0} />
        <ul className="divide-y divide-border/60">
          {results.data?.map((m) => (
            <li key={m.id} className="py-3 text-sm">
              <p className="font-semibold">
                {m.home?.name} v {m.away?.name}
              </p>
              <p>{m.result_text}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(m.scheduled_at).toLocaleDateString()}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {(
          [
            ["Top run scorers", runs, "runs", "Runs"],
            ["Top wicket takers", wickets, "wickets", "Wickets"],
          ] as const
        ).map(([title, query, key, label]) => (
          <section key={key} className="panel p-4">
            <h2 className="font-display text-lg font-semibold">{title}</h2>
            <SectionState query={query} empty={query.data?.length === 0} />
            {query.data?.length ? (
              <>
                <SimpleBars data={bars(query.data, key)} dataKey={key} label={label} />
                <RankTable
                  head={[label]}
                  rows={query.data.slice(0, 5).map((r) => ({
                    key: r.player_id ?? "",
                    name: r.full_name ?? "",
                    sub: r.team_name ?? "",
                    cells: [r[key] ?? 0],
                  }))}
                />
              </>
            ) : null}
          </section>
        ))}
      </div>
    </AppShell>
  );
}
