/** Cricket domain types (Model layer). */

export type AppRole = "management" | "coach" | "analyst" | "player" | "guest";
export type PlayerRole = "batter" | "bowler" | "all-rounder" | "wicketkeeper";

export interface Team {
  id: string;
  name: string;
  short_name: string;
  country: string;
  accent: string;
  flag: string;
  t20i_rating: number;
}

export interface PlayerStats {
  span: "last_3y" | "career";
  matches: number;
  innings: number;
  runs: number;
  balls_faced: number;
  high_score: number;
  batting_avg: number;
  strike_rate: number;
  fifties: number;
  hundreds: number;
  wickets: number;
  balls_bowled: number;
  runs_conceded: number;
  economy: number;
  bowling_avg: number;
  best_bowling: string;
  catches: number;
}

export interface PhaseStat {
  phase: string;
  vs_type: string;
  runs: number;
  balls: number;
  strike_rate: number;
  dismissals: number;
}

export interface Player {
  id: string;
  team_id: string;
  full_name: string;
  country: string;
  role: PlayerRole;
  batting_style: string;
  bowling_style: string | null;
  dob: string | null;
  is_captain: boolean;
  player_stats?: PlayerStats[];
  player_phase_stats?: PhaseStat[];
}

export interface PitchInput {
  grass_cover: number;
  moisture: number;
  hardness: number;
  cracks: number;
  bounce: number;
  weather: string;
  dew_expected: boolean;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  country: string;
  capacity: number;
  avg_first_innings: number;
  pace_factor: number;
  spin_factor: number;
  pitch_type:
    "Pace & Bounce" | "Spin & Turn" | "Batting Paradise" | "Balanced Seam" | "Maritime Swing";
  boundary_dimensions: { straight: number; square: number };
  toss_preference: "Bat First" | "Bowl First";
  chase_win_pct: number;
  default_pitch: PitchInput;
  notes: string;
}

export const ROLE_LABELS: Record<AppRole, string> = {
  management: "Management",
  coach: "Coach",
  analyst: "Analyst",
  player: "Player",
  guest: "Guest",
};
