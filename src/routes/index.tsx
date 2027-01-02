import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Brain,
  LineChart,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  ArrowRight,
} from "lucide-react";

import heroImage from "../assets/hero-stadium.jpg";
import analysisRoom from "../assets/analysis-room.jpg";
import pitchCloseup from "../assets/pitch-closeup.jpg";
import { Button } from "@/views/components/ui/button";
import { TimeClock } from "@/views/components/layout/TimeClock";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CrickIQ — AI Cricket Analytics & Squad Selection for Coaches" },
      {
        name: "description",
        content:
          "Three years of men's international cricket from India, Australia, England, Pakistan and New Zealand: analytics, team selection, live match scoring and AI analysis.",
      },
      { property: "og:title", content: "CrickIQ — AI Cricket Analytics & Squad Selection" },
      {
        property: "og:description",
        content:
          "Playing XI suggestions, pitch and opponent analysis and ball-by-ball scoring in one app.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const modules = [
  {
    to: "/dashboard",
    icon: Sparkles,
    title: "Command Dashboard",
    body: "Recent international results and the leading run scorers and wicket takers.",
  },
  {
    to: "/teams",
    icon: Users,
    title: "Teams & Players",
    body: "Squads of five teams with Test, ODI and T20I records and estimated roles.",
  },
  {
    to: "/selection",
    icon: Target,
    title: "Playing XI Recommendation",
    body: "A suggested XI from recent form, balanced between batting, bowling and keeping.",
  },
  {
    to: "/pitch",
    icon: Activity,
    title: "Pitch Analysis",
    body: "A ground's scoring record plus the conditions you observe, explained by AI.",
  },
  {
    to: "/opponent",
    icon: Brain,
    title: "Opponent Analysis",
    body: "Recent form, head-to-head record and a win estimate, with AI tactical notes.",
  },
  {
    to: "/development",
    icon: LineChart,
    title: "Player Development",
    body: "Training plans from a player's figures, with progress tracking.",
  },
  {
    to: "/analytics",
    icon: BarChart3,
    title: "Analytics",
    body: "Team win rates, player leaderboards and ground averages.",
  },
  {
    to: "/reports",
    icon: ShieldCheck,
    title: "Reports",
    body: "Player, result, ground and points table reports as PDF.",
  },
];

function Landing() {
  return (
    <div className="min-h-screen">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-border/60 bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            <span className="font-display text-xl font-semibold tracking-wide">CrickIQ</span>
          </div>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#modules" className="transition-colors hover:text-foreground">
              Modules
            </a>
            <a href="#data" className="transition-colors hover:text-foreground">
              Data
            </a>
            <a href="#ai" className="transition-colors hover:text-foreground">
              AI
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <TimeClock className="hidden sm:flex" />
            <Button asChild variant="outline" size="sm">
              <Link to="/auth">Sign In</Link>
            </Button>
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/dashboard">Open Dashboard</Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="dark relative flex min-h-[92vh] items-center overflow-hidden bg-background pt-16 text-foreground">
        <img
          src={heroImage}
          alt="Floodlit international cricket stadium seen from behind the bowler's arm"
          width={1920}
          height={1088}
          className="absolute inset-0 size-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/85 to-background/40" />
        <div className="relative mx-auto w-full max-w-6xl px-5 py-20">
          <p className="label-caps">Tests · ODIs · T20Is · last 3 years</p>
          <h1 className="mt-4 max-w-3xl text-5xl leading-[1.05] font-semibold sm:text-6xl md:text-7xl">
            Pick the right XI before the toss, not after the post-mortem.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            CrickIQ is a decision-support app for cricket coaches and team staff: real international
            match records, ball-by-ball scoring, and suggestions that show the figures behind them.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link to="/dashboard">Enter Platform</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/auth">Create Account</Link>
            </Button>
          </div>
          <dl className="mt-14 grid max-w-3xl grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              ["5", "National teams"],
              ["3", "Match formats"],
              ["3", "Years of matches"],
              ["PDF", "Report downloads"],
            ].map(([v, l]) => (
              <div key={l}>
                <dd className="stat-value gradient-text">{v}</dd>
                <dt className="label-caps mt-1">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="modules" className="mx-auto max-w-6xl px-5 py-24">
        <h2 className="text-4xl font-semibold sm:text-5xl">
          Everything a support staff actually does
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Selection, analysis, scoring and player development, all working from the same match
          records.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <Link
              key={m.title}
              to={m.to}
              className="panel p-5 transition-all hover:border-primary/50 hover:bg-card/90 group flex flex-col justify-between"
            >
              <div>
                <m.icon className="size-5 text-primary group-hover:scale-110 transition-transform" />
                <h3 className="mt-4 text-xl font-semibold">{m.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{m.body}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-border/40 text-xs font-semibold text-primary flex items-center gap-1">
                Open Feature{" "}
                <ArrowRight className="size-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section id="data" className="border-y border-border/60 bg-card/40">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-24 lg:grid-cols-2">
          <div>
            <p className="label-caps">The dataset</p>
            <h2 className="mt-3 text-4xl font-semibold">
              Real international records. No invented players.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Figures come from ball-by-ball records of men's internationals involving India,
              Australia, England, Pakistan and New Zealand, published by Cricsheet (ODC-BY).
              Franchise leagues such as the IPL are left out.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Batting: runs, average and strike rate",
                "Bowling: wickets and economy",
                "Recent form over each player's last ten matches per format",
                "Grounds: matches played and average first-innings score",
              ].map((t) => (
                <li key={t} className="flex gap-3">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="text-muted-foreground">{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <img
            src={analysisRoom}
            alt="Analysts reviewing cricket performance data on large screens"
            loading="lazy"
            width={1280}
            height={720}
            className="panel w-full object-cover"
          />
        </div>
      </section>

      <section
        id="ai"
        className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-24 lg:grid-cols-2"
      >
        <img
          src={pitchCloseup}
          alt="Close-up of a dry, cracked cricket pitch surface"
          loading="lazy"
          width={1280}
          height={720}
          className="panel order-2 w-full object-cover lg:order-1"
        />
        <div className="order-1 lg:order-2">
          <p className="label-caps">Explainable AI</p>
          <h2 className="mt-3 text-4xl font-semibold">Figures first, explanation second</h2>
          <p className="mt-4 text-muted-foreground">
            Statistics and estimates are calculated from stored matches. AI explains them in plain
            language and can be wrong, so check it before acting.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              ["Win estimate", "Recent form, head to head and record at the ground"],
              ["XI suggestion", "Best-rated players under team balance rules"],
              ["Pitch analysis", "Ground history and your own observations"],
              ["Training plans", "Priorities and drills from a player's figures"],
            ].map(([t, s]) => (
              <div key={t} className="panel p-4">
                <p className="font-display text-lg">{t}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border/60">
        <div className="mx-auto max-w-3xl px-5 py-24 text-center">
          <h2 className="text-4xl font-semibold sm:text-5xl">Ready for the next series?</h2>
          <p className="mt-4 text-muted-foreground">
            Create your account and set up your first match.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link to="/dashboard">Enter CrickIQ</Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border/60 py-8">
        <p className="mx-auto max-w-6xl px-5 text-sm text-muted-foreground">
          CrickIQ · International cricket analytics and team management.
        </p>
      </footer>
    </div>
  );
}
