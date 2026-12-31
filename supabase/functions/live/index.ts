// Fetches current matches from CricketData.org so the API key stays on the server.
// Secret: CRICKETDATA_API_KEY.
import { toLiveMatches } from "./matches.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-region",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
// At most 2 calls every 30 minutes keeps within the free 100 calls a day.
const REFRESH_MS = 30 * 60_000;

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

async function fetchMatches(key: string) {
  const all = [];
  for (const offset of [0, 25]) {
    const res = await fetch(
      `https://api.cricapi.com/v1/currentMatches?apikey=${encodeURIComponent(key)}&offset=${offset}`,
      { signal: AbortSignal.timeout(15_000) },
    );
    const json = await res.json();
    if (json.status !== "success") throw new Error(json.reason ?? `status ${res.status}`);
    all.push(...(json.data ?? []));
    if ((json.info?.totalRows ?? 0) <= offset + 25) break;
  }
  return toLiveMatches(all);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply({ error: "Use POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const user = await fetch(`${url}/auth/v1/user`, {
    headers: {
      apikey: Deno.env.get("SUPABASE_ANON_KEY")!,
      Authorization: req.headers.get("Authorization") ?? "",
    },
  });
  if (!user.ok) return reply({ error: "Please sign in again." }, 401);

  const key = Deno.env.get("CRICKETDATA_API_KEY")?.trim();
  if (!key) return reply({ error: "The CRICKETDATA_API_KEY secret has not been added yet." }, 503);

  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db = async (query: string, patch?: unknown) => {
    const res = await fetch(`${url}/rest/v1/live_cache?id=eq.1${query}`, {
      method: patch ? "PATCH" : "GET",
      headers: {
        apikey: service,
        Authorization: `Bearer ${service}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: patch ? JSON.stringify(patch) : undefined,
    });
    if (!res.ok) throw new Error(`cache ${res.status}`);
    return res.json();
  };

  try {
    // Only the request that moves attempted_at forward calls the provider.
    const due = new Date(Date.now() - REFRESH_MS).toISOString();
    const claimed = await db(`&attempted_at=lt.${due}`, { attempted_at: new Date().toISOString() });
    if (claimed.length) {
      try {
        const matches = await fetchMatches(key);
        await db("", { matches, fetched_at: new Date().toISOString(), error: null });
      } catch (e) {
        // Network errors quote the request address, so hide the key before logging.
        const detail = String(e)
          .replaceAll(encodeURIComponent(key), "[key]")
          .replaceAll(key, "[key]");
        console.error("CricketData error", detail);
        await db("", { error: "CricketData could not be reached or refused the request." });
      }
    }
    const [row] = await db("");
    return reply({ matches: row.matches, fetchedAt: row.fetched_at, error: row.error });
  } catch {
    return reply({ error: "Live scores are unavailable right now." }, 500);
  }
});
