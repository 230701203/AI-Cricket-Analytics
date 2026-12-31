/**
 * Fetches current matches from this computer and saves them for the Live scores page.
 * Needed because CricketData resets connections from Supabase.
 * Settings go in .env.sync (ignored by git): DATABASE_URL and CRICKETDATA_API_KEY.
 * `--watch` repeats every 30 minutes, which stays within the free daily limit.
 */
import { Client } from "pg";
import { toLiveMatches } from "../../supabase/functions/live/matches.ts";

const url = process.env["DATABASE_URL"];
const key = process.env["CRICKETDATA_API_KEY"]?.trim();
if (!url || !key) {
  console.error("Set DATABASE_URL and CRICKETDATA_API_KEY in .env.sync (see docs/SETUP.md).");
  process.exit(1);
}

async function sync(apiKey: string) {
  const all = [];
  for (const offset of [0, 25]) {
    const res = await fetch(
      `https://api.cricapi.com/v1/currentMatches?apikey=${encodeURIComponent(apiKey)}&offset=${offset}`,
      { signal: AbortSignal.timeout(15_000) },
    );
    const json = await res.json();
    if (json.status !== "success")
      throw new Error(`CricketData said: ${json.reason ?? res.status}`);
    all.push(...(json.data ?? []));
    if ((json.info?.totalRows ?? 0) <= offset + 25) break;
  }
  const matches = toLiveMatches(all);
  const db = new Client({ connectionString: url });
  await db.connect();
  try {
    // Moving attempted_at stops the server function retrying for 30 minutes.
    await db.query(
      "update public.live_cache set matches = $1, fetched_at = now(), attempted_at = now(), error = null",
      [JSON.stringify(matches)],
    );
  } finally {
    await db.end();
  }
  console.log(`${new Date().toLocaleTimeString()}: saved ${matches.length} matches.`);
}

const report = (e: unknown) => {
  const cause = e instanceof Error && e.cause instanceof Error ? ` (${e.cause.message})` : "";
  console.error(`${String(e)}${cause}`.replaceAll(key, "[key]"));
  process.exitCode = 1;
};

await sync(key).catch(report);
if (process.argv.includes("--watch")) setInterval(() => void sync(key).catch(report), 30 * 60_000);
