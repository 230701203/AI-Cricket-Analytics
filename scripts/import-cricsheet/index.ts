/**
 * Imports the last three years of men's international matches involving the tracked teams.
 *
 *   DATABASE_URL=postgresql://... npm run import:cricsheet
 *   npm run import:cricsheet -- --dry-run            (count only, writes nothing)
 *   npm run import:cricsheet -- downloads/*.zip      (use files you already have)
 */
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { Client } from "pg";
import { loadMatch } from "./load";
import { isWanted, parseMatch, type CricsheetMatch } from "./parse";

const SOURCES = ["tests", "odis", "t20s"].map(
  (n) => `https://cricsheet.org/downloads/${n}_male_json.zip`,
);

async function read(source: string): Promise<Uint8Array> {
  if (!source.startsWith("https://")) return readFile(source);
  const res = await fetch(source);
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${source}`);
  return new Uint8Array(await res.arrayBuffer());
}

/** Yields [matchId, json] pairs from a .zip of matches or a single .json file. */
function* files(source: string, data: Uint8Array): Generator<[string, string]> {
  if (source.endsWith(".json")) {
    yield [basename(source, ".json"), strFromU8(data)];
    return;
  }
  const entries = unzipSync(data, { filter: (f) => f.name.endsWith(".json") });
  for (const [name, bytes] of Object.entries(entries))
    yield [basename(name, ".json"), strFromU8(bytes)];
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const sources = args.filter((a) => !a.startsWith("--"));
  const cutoff = new Date();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 3);
  const since = cutoff.toISOString().slice(0, 10);

  const url = process.env["DATABASE_URL"];
  if (!url && !dryRun) throw new Error("Set DATABASE_URL, or pass --dry-run");
  const db = dryRun ? null : new Client({ connectionString: url });
  await db?.connect();

  let matches = 0;
  let balls = 0;
  const failed: string[] = [];
  try {
    for (const source of sources.length ? sources : SOURCES) {
      console.log(`Reading ${source}`);
      for (const [id, text] of files(source, await read(source))) {
        try {
          const json = JSON.parse(text) as CricsheetMatch;
          if (!isWanted(json, since)) continue;
          const parsed = parseMatch(id, json);
          if (db) await loadMatch(db, parsed);
          matches += 1;
          balls += parsed.innings.reduce((n, i) => n + i.balls_log.length, 0);
          if (matches % 50 === 0) console.log(`  ${matches} matches`);
        } catch (error) {
          failed.push(`${id}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }
    await db?.query("select public.refresh_player_profiles()");
    const summary = `${matches} matches, ${balls} deliveries since ${since}${dryRun ? " (dry run)" : ""}`;
    console.log(`${summary}; ${failed.length} failed`);
    failed.slice(0, 10).forEach((f) => console.error(`  ${f}`));
    await db?.query(
      "insert into public.sync_logs (source, status, detail, finished_at) values ('cricsheet', $1, $2, now())",
      [failed.length ? "partial" : "ok", `${summary}; ${failed.length} failed`],
    );
    if (failed.length || matches === 0) process.exitCode = 1;
  } finally {
    await db?.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
