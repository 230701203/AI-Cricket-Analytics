import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import {
  Activity,
  Sparkles,
  Save,
  CheckCircle2,
  Sliders,
  MapPin,
  Sun,
  CloudRain,
  Wind,
  Flame,
  Users,
  Target,
  Shield,
  Layers,
  TrendingUp,
  Compass,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { Button } from "@/views/components/ui/button";
import { Badge } from "@/views/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/views/components/ui/select";
import { Slider } from "@/views/components/ui/slider";
import { Switch } from "@/views/components/ui/switch";
import { Label } from "@/views/components/ui/label";
import { Progress } from "@/views/components/ui/progress";
import { venuesQuery, pitchReportsQuery, saveLocalPitchReport, qk } from "@/models/data";
import { readPitch, type PitchInput, type PitchVerdict } from "@/services/engine";
import type { Venue, PitchReport } from "@/models/mock-data";

export const Route = createFileRoute("/_authenticated/pitch")({
  head: () => ({
    meta: [
      { title: "AI Pitch & Stadium Intelligence — CrickIQ" },
      {
        name: "description",
        content:
          "Physics-based pitch condition reading, real-time stadium analytics, toss strategy, and phase-by-phase par score forecasting across 22 world-class international venues.",
      },
    ],
  }),
  component: PitchAnalysisPage,
});

const COUNTRY_FILTERS = [
  { code: "ALL", label: "All Grounds", flag: "🌍" },
  { code: "India", label: "India", flag: "🇮🇳" },
  { code: "Australia", label: "Australia", flag: "🇦🇺" },
  { code: "England", label: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
  { code: "South Africa", label: "South Africa", flag: "🇿🇦" },
  { code: "Pakistan", label: "Pakistan", flag: "🇵🇰" },
  { code: "New Zealand", label: "New Zealand", flag: "🇳🇿" },
  { code: "West Indies", label: "West Indies", flag: "🏝️" },
  { code: "Sri Lanka", label: "Sri Lanka", flag: "🇱🇰" },
];

function PitchAnalysisPage() {
  const queryClient = useQueryClient();
  const { data: venues = [] } = useQuery(venuesQuery);
  const { data: savedReports = [] } = useQuery(pitchReportsQuery);

  const [selectedCountry, setSelectedCountry] = useState<string>("ALL");
  const [selectedVenueId, setSelectedVenueId] = useState<string>("ven-8"); // Default to Perth (Optus Stadium) or Wankhede

  const currentVenue = (venues as Venue[]).find((v) => v.id === selectedVenueId) || venues[0];

  // Pitch Sliders State initialized from default venue
  const [grassCover, setGrassCover] = useState(currentVenue?.default_pitch?.grass_cover ?? 65);
  const [moisture, setMoisture] = useState(currentVenue?.default_pitch?.moisture ?? 40);
  const [hardness, setHardness] = useState(currentVenue?.default_pitch?.hardness ?? 90);
  const [cracks, setCracks] = useState(currentVenue?.default_pitch?.cracks ?? 10);
  const [bounce, setBounce] = useState(currentVenue?.default_pitch?.bounce ?? 90);
  const [weather, setWeather] = useState(currentVenue?.default_pitch?.weather ?? "Clear");
  const [dewExpected, setDewExpected] = useState(
    currentVenue?.default_pitch?.dew_expected ?? false,
  );

  const filteredVenues = useMemo(() => {
    if (selectedCountry === "ALL") return venues as Venue[];
    return (venues as Venue[]).filter((v) => v.country === selectedCountry);
  }, [venues, selectedCountry]);

  const pitchInput: PitchInput = useMemo(
    () => ({
      grass_cover: grassCover,
      moisture,
      hardness,
      cracks,
      bounce,
      weather,
      dew_expected: dewExpected,
    }),
    [grassCover, moisture, hardness, cracks, bounce, weather, dewExpected],
  );

  const verdict: PitchVerdict = useMemo(() => {
    return readPitch(pitchInput, currentVenue?.avg_first_innings || 170, currentVenue);
  }, [pitchInput, currentVenue]);

  function loadVenuePreset(v: Venue) {
    setSelectedVenueId(v.id);
    if (v.default_pitch) {
      setGrassCover(v.default_pitch.grass_cover);
      setMoisture(v.default_pitch.moisture);
      setHardness(v.default_pitch.hardness);
      setCracks(v.default_pitch.cracks);
      setBounce(v.default_pitch.bounce);
      setWeather(v.default_pitch.weather);
      setDewExpected(v.default_pitch.dew_expected);
    } else {
      setGrassCover(50);
      setMoisture(50);
      setHardness(60);
      setCracks(30);
      setBounce(60);
      setDewExpected(false);
    }
    toast.info(`Loaded real-time pitch physics for ${v.name}`);
  }

  function handleSaveReport() {
    saveLocalPitchReport({
      venue_name: currentVenue?.name || "Match Venue",
      grass_cover: grassCover,
      moisture,
      hardness,
      cracks,
      bounce,
      weather,
      dew_expected: dewExpected,
      ai_verdict: verdict,
    });
    queryClient.invalidateQueries({ queryKey: qk.pitchReports });
    toast.success("Pitch report saved to database!");
  }

  return (
    <AppShell
      title="AI Pitch & Stadium Intelligence"
      subtitle="Physics-based surface condition analysis, stadium dimensions, toss call, and phase-by-phase scoring projections across 22 world-class venues."
      actions={
        <Button onClick={handleSaveReport} size="sm">
          <Save className="size-4 mr-1" /> Save Report
        </Button>
      }
    >
      {/* Venue Presets Navigation Bar */}
      <div className="panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <MapPin className="size-3.5 text-primary" /> Stadium Presets ({filteredVenues.length} of{" "}
            {venues.length} World-Class Venues)
          </div>
          {/* Country Filter Pills */}
          <div className="flex flex-wrap items-center gap-1">
            {COUNTRY_FILTERS.map((c) => (
              <button
                key={c.code}
                onClick={() => setSelectedCountry(c.code)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-all ${
                  selectedCountry === c.code
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {c.flag} {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Stadium Buttons */}
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
          {filteredVenues.map((v) => {
            const isSelected = selectedVenueId === v.id;
            return (
              <button
                key={v.id}
                onClick={() => loadVenuePreset(v)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs text-left transition-all flex items-center gap-2 ${
                  isSelected
                    ? "border-primary bg-primary/10 text-primary font-semibold ring-1 ring-primary shadow-xs"
                    : "border-border/60 bg-card hover:bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                <div>
                  <div className="font-medium text-foreground truncate max-w-[170px]">{v.name}</div>
                  <div className="text-[10px] text-muted-foreground">
                    {v.city} ·{" "}
                    <span className="text-primary font-mono">{v.avg_first_innings} par</span>
                  </div>
                </div>
                {v.pitch_type && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-mono uppercase ${
                      v.pitch_type.includes("Pace")
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : v.pitch_type.includes("Spin")
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          : "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                    }`}
                  >
                    {v.pitch_type.split(" ")[0]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Stadium Overview Card */}
      {currentVenue && (
        <div className="panel p-4 mt-4 bg-card/60 border border-border/80">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-xs">
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                🏟️ Stadium
              </span>
              <p className="font-semibold text-foreground text-sm truncate">{currentVenue.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {currentVenue.city}, {currentVenue.country}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                👥 Seating Capacity
              </span>
              <p className="font-mono font-bold text-foreground text-sm">
                {currentVenue.capacity ? currentVenue.capacity.toLocaleString() : "35,000"}
              </p>
              <p className="text-[11px] text-muted-foreground">Colosseum Scale</p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                📏 Boundaries
              </span>
              <p className="font-mono font-bold text-foreground text-sm">
                {currentVenue.boundary_dimensions
                  ? `${currentVenue.boundary_dimensions.straight}m / ${currentVenue.boundary_dimensions.square}m`
                  : "70m / 66m"}
              </p>
              <p className="text-[11px] text-muted-foreground">Straight / Square</p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                ⚡ Bias Index
              </span>
              <p className="font-mono font-bold text-sm">
                <span className="text-emerald-600 dark:text-emerald-400">
                  {currentVenue.pace_factor}x Pace
                </span>{" "}
                ·{" "}
                <span className="text-amber-600 dark:text-amber-400">
                  {currentVenue.spin_factor}x Spin
                </span>
              </p>
              <p className="text-[11px] text-muted-foreground">
                {currentVenue.pitch_type || "Standard"}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                🪙 Historical Toss
              </span>
              <p className="font-semibold text-foreground text-sm">
                {currentVenue.toss_preference || "Bowl First"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                <span className="font-mono font-bold text-primary">
                  {currentVenue.chase_win_pct || 52}%
                </span>{" "}
                Chase Win Rate
              </p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                📊 Historical Par
              </span>
              <p className="font-mono font-extrabold text-foreground text-sm">
                {currentVenue.avg_first_innings}{" "}
                <span className="text-[10px] text-muted-foreground font-normal">runs</span>
              </p>
              <p className="text-[11px] text-muted-foreground">T20 1st Innings Baseline</p>
            </div>
          </div>
          {currentVenue.notes && (
            <p className="mt-2.5 pt-2 border-t border-border/40 text-[11px] text-muted-foreground italic leading-relaxed">
              💡 {currentVenue.notes}
            </p>
          )}
        </div>
      )}

      {/* Main Grid: Parameters & AI Verdict */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left 5 Cols: Sliders */}
        <div className="panel p-5 space-y-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border/50 pb-3">
            <h3 className="font-display text-base font-semibold flex items-center gap-2">
              <Sliders className="size-4 text-primary" /> Surface Physical Parameters
            </h3>
            <Badge variant="secondary" className="font-mono text-xs">
              {weather}
            </Badge>
          </div>

          <div className="space-y-4 text-xs">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">🌿 Grass Cover (Seam movement)</span>
                <span className="font-mono font-bold text-primary">{grassCover}%</span>
              </div>
              <Slider
                value={[grassCover]}
                onValueChange={([v]) => setGrassCover(v ?? 0)}
                max={100}
                step={5}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">💧 Moisture Level (Early swing & bite)</span>
                <span className="font-mono font-bold text-primary">{moisture}%</span>
              </div>
              <Slider
                value={[moisture]}
                onValueChange={([v]) => setMoisture(v ?? 0)}
                max={100}
                step={5}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">🪨 Pitch Hardness (Carry & pace)</span>
                <span className="font-mono font-bold text-primary">{hardness}%</span>
              </div>
              <Slider
                value={[hardness]}
                onValueChange={([v]) => setHardness(v ?? 0)}
                max={100}
                step={5}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">⚡ Surface Cracks (Turn & grip)</span>
                <span className="font-mono font-bold text-primary">{cracks}%</span>
              </div>
              <Slider
                value={[cracks]}
                onValueChange={([v]) => setCracks(v ?? 0)}
                max={100}
                step={5}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">⬆️ Bounce Index (True / Uneven)</span>
                <span className="font-mono font-bold text-primary">{bounce}%</span>
              </div>
              <Slider
                value={[bounce]}
                onValueChange={([v]) => setBounce(v ?? 0)}
                max={100}
                step={5}
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-border/50">
              <Label className="text-xs font-medium">Weather Outlook</Label>
              <Select value={weather} onValueChange={setWeather}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Clear">Clear & Sunny</SelectItem>
                  <SelectItem value="Overcast">Overcast / Cloud Cover (Heavy Swing)</SelectItem>
                  <SelectItem value="Humid">Humid / Sticky (Evening Dew Likely)</SelectItem>
                  <SelectItem value="Hot & dry">Hot & Dry (Spin & Reverse Swing)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border/50">
              <div>
                <Label htmlFor="dew-p" className="text-xs font-medium cursor-pointer">
                  Evening Dew Factor Expected
                </Label>
                <p className="text-[10px] text-muted-foreground">
                  Wet outfield hampers second-innings grip & control
                </p>
              </div>
              <Switch id="dew-p" checked={dewExpected} onCheckedChange={setDewExpected} />
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Verdict Dashboard */}
        <div className="space-y-6 lg:col-span-7">
          <div className="panel p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-4">
              <div>
                <Badge variant="default" className="text-xs mb-1">
                  <Sparkles className="size-3 mr-1" /> AI Real-Time Surface Verdict
                </Badge>
                <h3 className="font-display text-2xl font-bold text-foreground">
                  {verdict.headline}
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-muted-foreground">Projected 1st Innings Par</span>
                <p className="font-display text-3xl font-extrabold text-primary">
                  {verdict.projectedFirstInnings}{" "}
                  <span className="text-sm font-normal text-muted-foreground">runs</span>
                </p>
                <span className="text-[11px] text-muted-foreground block">
                  2nd Innings Target Trend:{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {verdict.projectedSecondInnings} runs
                  </span>
                </span>
              </div>
            </div>

            {/* Pace vs Spin Gauge */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-emerald-600 dark:text-emerald-400">
                  ⚡ Pace / Seam: {verdict.paceBias}%
                </span>
                <span className="text-amber-600 dark:text-amber-400">
                  🌀 Spin / Turn: {verdict.spinBias}%
                </span>
              </div>
              <Progress value={verdict.paceBias} className="h-3" />
            </div>

            {/* Phase by Phase Score & Wickets Forecast */}
            {verdict.phases && (
              <div className="rounded-xl border border-border/70 bg-card/60 p-4 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Layers className="size-3.5 text-primary" /> Phase-by-Phase Par Projections
                </span>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg border border-border/50 bg-secondary/30 p-2.5">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                      Powerplay (1-6)
                    </span>
                    <p className="font-mono text-base font-bold text-foreground mt-0.5">
                      {verdict.phases.powerplayRuns[0]} - {verdict.phases.powerplayRuns[1]}
                    </p>
                    <span className="text-[10px] text-muted-foreground">
                      Exp. Wkts: {verdict.phases.powerplayWickets}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border/50 bg-secondary/30 p-2.5">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                      Middle (7-15)
                    </span>
                    <p className="font-mono text-base font-bold text-foreground mt-0.5">
                      {verdict.phases.middleRuns[0]} - {verdict.phases.middleRuns[1]}
                    </p>
                    <span className="text-[10px] text-muted-foreground">
                      Exp. Wkts: {verdict.phases.middleWickets}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border/50 bg-secondary/30 p-2.5">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                      Death (16-20)
                    </span>
                    <p className="font-mono text-base font-bold text-foreground mt-0.5">
                      {verdict.phases.deathRuns[0]} - {verdict.phases.deathRuns[1]}
                    </p>
                    <span className="text-[10px] text-muted-foreground">
                      Exp. Wkts: {verdict.phases.deathWickets}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Toss Recommendation Card */}
            <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <Compass className="size-3.5" /> Toss Strategy Call
              </span>
              <p className="text-sm font-semibold text-foreground leading-relaxed">
                {verdict.tossAdvice}
              </p>
            </div>

            {/* Archetype Tactical Suggestions */}
            {(verdict.recommendedBowlerArchetypes || verdict.recommendedBatterArchetypes) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-border/60 bg-card p-3 space-y-1.5">
                  <span className="font-semibold text-muted-foreground block text-[11px]">
                    🎯 Prized Bowler Archetypes
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {verdict.recommendedBowlerArchetypes?.map((a, i) => (
                      <Badge key={i} variant="outline" className="text-[10px] font-normal py-0">
                        {a}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg border border-border/60 bg-card p-3 space-y-1.5">
                  <span className="font-semibold text-muted-foreground block text-[11px]">
                    🏏 Prized Batter Archetypes
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {verdict.recommendedBatterArchetypes?.map((a, i) => (
                      <Badge key={i} variant="outline" className="text-[10px] font-normal py-0">
                        {a}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tactical Notes Bullets */}
            <div className="space-y-3">
              <h4 className="font-display text-sm font-semibold flex items-center gap-1.5">
                <Shield className="size-4 text-primary" /> Surface Intelligence & Match Blueprint
              </h4>
              <div className="space-y-2">
                {verdict.bullets.map((b, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 rounded-lg border border-border/60 p-3 text-xs"
                  >
                    <CheckCircle2 className="size-4 shrink-0 text-primary mt-0.5" />
                    <span className="text-foreground leading-relaxed">{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Saved Reports History */}
          {savedReports.length > 0 && (
            <div className="panel p-5">
              <h4 className="font-display text-base font-semibold mb-3">
                Recent Saved Pitch Reports
              </h4>
              <div className="space-y-2">
                {savedReports.slice(0, 3).map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-border/50 p-3 text-xs flex justify-between items-center"
                  >
                    <div>
                      <p className="font-semibold">{r.venue_name}</p>
                      <p className="text-muted-foreground">
                        {r.ai_verdict?.headline || "Surface analysis"}
                      </p>
                    </div>
                    <span className="font-mono text-primary font-bold">
                      {r.ai_verdict?.projectedFirstInnings || 170} par
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
