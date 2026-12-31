/** Practice auction rules and valuations. Pure functions. Prices are in crore. */
import { rate, type Candidate, type Role } from "./selection";

export const SQUAD_LIMIT = 25;

/**
 * A guide price from T20I figures. It is a rule of thumb for practice,
 * not a market price.
 */
export function valuation(c: Candidate) {
  const { batting, bowling } = rate(c, "t20");
  // An all-rounder's second skill counts, but less than the first.
  const score = Math.max(batting, bowling) + 0.5 * Math.min(batting, bowling);
  return {
    value: Math.round(Math.max(0.5, score * 0.35) * 4) / 4,
    batting: Math.round(batting * 10) / 10,
    bowling: Math.round(bowling * 10) / 10,
  };
}

export interface Lot {
  sold_price: number | null;
  is_bought: boolean;
  role: Role | null;
}

export function squadSummary(lots: Lot[], budget: number) {
  const bought = lots.filter((l) => l.is_bought);
  const spent = bought.reduce((n, l) => n + (l.sold_price ?? 0), 0);
  const roles = { batter: 0, bowler: 0, "all-rounder": 0, wicketkeeper: 0 };
  for (const l of bought) if (l.role) roles[l.role] += 1;
  return {
    count: bought.length,
    spent: Math.round(spent * 100) / 100,
    remaining: Math.round((budget - spent) * 100) / 100,
    roles,
  };
}

/** Why a bid cannot be accepted, or null if it can. */
export function bidProblem(price: number, base: number, remaining: number, count: number) {
  if (!Number.isFinite(price) || price <= 0) return "Enter a price.";
  if (price < base) return `The base price is ${base} Cr.`;
  if (price > remaining) return `Only ${remaining} Cr is left.`;
  if (count >= SQUAD_LIMIT) return `A squad can have at most ${SQUAD_LIMIT} players.`;
  return null;
}
