/** Saved scores older than this are never presented as live. */
const STALE_MS = 45 * 60_000;

export function isStale(fetchedAt: string | null, now = Date.now()) {
  return !fetchedAt || now - Date.parse(fetchedAt) > STALE_MS;
}

export function matchState(m: { started: boolean; ended: boolean }, stale: boolean) {
  if (m.ended) return "Finished";
  if (!m.started) return "Upcoming";
  return stale ? "Was in progress" : "In progress";
}
