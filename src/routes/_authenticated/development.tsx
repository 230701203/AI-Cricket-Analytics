import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import {
  LineChart,
  Sparkles,
  Target,
  Zap,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Dumbbell,
  Award,
  Flame,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

import { AppShell } from "@/views/components/layout/AppShell";
import { Button } from "@/views/components/ui/button";
import { Badge } from "@/views/components/ui/badge";
import { Input } from "@/views/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/views/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/views/components/ui/table";
import { playersQuery, teamsQuery } from "@/models/data";
import { developmentPlan, impactScore, type DevelopmentInsight } from "@/services/engine";
import { statsFor, age, fmt, type Player, type Team } from "@/services/cricket";

export const Route = createFileRoute("/_authenticated/development")({
  head: () => ({
    meta: [
      { title: "Player Development & Drills — CrickIQ" },
      {
        name: "description",
        content: "Weakness detection from phase splits and AI-generated tailored training drills.",
      },
    ],
  }),
  component: PlayerDevelopmentPage,
});

function PlayerDevelopmentPage() {
  const { data: players = [] } = useQuery(playersQuery);
  const { data: teams = [] } = useQuery(teamsQuery);

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>("player-ind-1");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [searchQ, setSearchQ] = useState("");

  const selectedPlayer = (players as Player[]).find((p) => p.id === selectedPlayerId) || players[0];
  const playerTeam = (teams as Team[]).find((t) => t.id === selectedPlayer?.team_id);
  const s = selectedPlayer ? statsFor(selectedPlayer) : undefined;
  const imp = selectedPlayer ? impactScore(selectedPlayer) : null;

  const insight: DevelopmentInsight = useMemo(() => {
    if (!selectedPlayer) {
      return { strengths: [], weaknesses: [], drills: [], radar: [] };
    }
    return developmentPlan(selectedPlayer, selectedPlayer.player_phase_stats || []);
  }, [selectedPlayer]);

  const filteredPlayers = useMemo(() => {
    return (players as Player[]).filter((p) => {
      if (teamFilter !== "all" && p.team_id !== teamFilter) return false;
      if (searchQ && !p.full_name.toLowerCase().includes(searchQ.toLowerCase())) return false;
      return true;
    });
  }, [players, teamFilter, searchQ]);

  return (
    <AppShell
      title="Player Development & Drill Plans"
      subtitle="Statistical weakness detection against pace/spin by phase, with high-performance drill regimens."
    >
      {/* Player Search and Selector */}
      <div className="panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Select value={selectedPlayerId} onValueChange={setSelectedPlayerId}>
            <SelectTrigger className="h-9 w-64 text-sm font-semibold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {filteredPlayers.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.full_name} ({p.country} · {p.role})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={teamFilter} onValueChange={setTeamFilter}>
            <SelectTrigger className="h-9 w-36 text-xs">
              <SelectValue placeholder="All Teams" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Teams</SelectItem>
              {(teams as Team[]).map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.flag} {t.short_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Input
          placeholder="Filter player name…"
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          className="h-9 text-xs max-w-[200px]"
        />
      </div>

      {selectedPlayer && (
        <div className="mt-6 space-y-6">
          {/* Player Hero Card */}
          <div className="panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/50 pb-5">
              <div className="flex items-center gap-4">
                <div className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-2xl font-bold text-primary">
                  {playerTeam?.flag || "🏏"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-2xl font-bold">{selectedPlayer.full_name}</h2>
                    {selectedPlayer.is_captain && <Badge variant="outline">Captain</Badge>}
                    <Badge variant="secondary" className="capitalize">
                      {selectedPlayer.role}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {selectedPlayer.country} · {selectedPlayer.batting_style}
                    {selectedPlayer.bowling_style ? ` · ${selectedPlayer.bowling_style}` : ""}
                    {selectedPlayer.dob ? ` · Age ${age(selectedPlayer.dob)}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-center">
                  <span className="text-xs text-muted-foreground">Impact Rating</span>
                  <p className="font-display text-2xl font-bold text-primary">
                    ★ {imp?.total.toFixed(1) ?? "-"}
                  </p>
                </div>
                <div className="text-center">
                  <span className="text-xs text-muted-foreground">T20I Runs / SR</span>
                  <p className="font-display text-2xl font-bold">
                    {s?.runs || 0}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      ({fmt(s?.strike_rate, 1)})
                    </span>
                  </p>
                </div>
                <div className="text-center">
                  <span className="text-xs text-muted-foreground">Wickets / Econ</span>
                  <p className="font-display text-2xl font-bold">
                    {s?.wickets || 0}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      ({fmt(s?.economy)})
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* 5-Axis Metric Chart */}
            <div className="mt-6 grid gap-6 md:grid-cols-12 items-center">
              <div className="md:col-span-6 space-y-3">
                <h3 className="font-display text-base font-semibold">Skill Attribute Profile</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={insight.radar} layout="vertical">
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        domain={[0, 100]}
                        stroke="var(--muted-foreground)"
                        fontSize={11}
                      />
                      <YAxis
                        dataKey="metric"
                        type="category"
                        stroke="var(--muted-foreground)"
                        fontSize={11}
                        width={80}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "var(--popover)",
                          border: "1px solid var(--border)",
                          borderRadius: 8,
                          color: "var(--popover-foreground)",
                        }}
                      />
                      <Bar dataKey="value" fill="var(--primary)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Strengths & Weaknesses Breakdown */}
              <div className="md:col-span-6 space-y-4">
                {/* Strengths */}
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                    <CheckCircle2 className="size-4" /> Detected Strengths & Edges
                  </div>
                  <ul className="space-y-1 text-xs text-foreground">
                    {insight.strengths.map((st, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-500 font-bold">•</span>
                        <span>{st}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Weaknesses */}
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                    <AlertTriangle className="size-4" /> Development Vulnerabilities
                  </div>
                  <ul className="space-y-1 text-xs text-foreground">
                    {insight.weaknesses.map((w, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-500 font-bold">•</span>
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* AI Tailored Drill Regimen */}
          <div className="panel p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <Dumbbell className="size-5 text-primary" /> AI-Prescribed Training Drill Regimen
              </h3>
              <Badge variant="default">Custom Tailored Routine</Badge>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {insight.drills.map((drill, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-primary">
                      Drill Module #{idx + 1}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      High Intensity
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-foreground leading-relaxed">{drill}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Phase-by-Phase Splits Table */}
          {selectedPlayer.player_phase_stats && selectedPlayer.player_phase_stats.length > 0 && (
            <div className="panel p-6">
              <h3 className="font-display text-lg font-bold mb-4">
                Phase-by-Phase Performance Splits
              </h3>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Phase</TableHead>
                      <TableHead>Versus</TableHead>
                      <TableHead className="text-right">Runs</TableHead>
                      <TableHead className="text-right">Balls</TableHead>
                      <TableHead className="text-right">Strike Rate</TableHead>
                      <TableHead className="text-right">Dismissals</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedPlayer.player_phase_stats.map((stat, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-semibold capitalize">{stat.phase}</TableCell>
                        <TableCell className="capitalize">{stat.vs_type}</TableCell>
                        <TableCell className="text-right font-medium">{stat.runs}</TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {stat.balls}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-primary">
                          {stat.strike_rate.toFixed(1)}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {stat.dismissals}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
