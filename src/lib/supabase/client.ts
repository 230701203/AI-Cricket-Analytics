import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const url = import.meta.env["VITE_SUPABASE_URL"];
const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

if (!url || !key) {
  throw new Error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env and fill it in.",
  );
}

/** True when the request was made with a guest's session. */
function fromGuest(init?: RequestInit) {
  const token = new Headers(init?.headers).get("Authorization")?.split(".")[1];
  if (!token) return false;
  try {
    return JSON.parse(atob(token.replace(/-/g, "+").replace(/_/g, "/"))).is_anonymous === true;
  } catch {
    return false;
  }
}

// When the database refuses a guest's save, say why in words they can act on.
const explainingFetch: typeof fetch = async (input, init) => {
  const res = await fetch(input, init);
  if (res.status !== 403 || !fromGuest(init)) return res;
  const body = await res
    .clone()
    .json()
    .catch(() => null);
  if (body?.code !== "42501") return res;
  return new Response(
    JSON.stringify({ ...body, message: "Guests cannot save. Create a free account first." }),
    { status: 403, headers: res.headers },
  );
};

export const supabase = createClient<Database>(url, key, { global: { fetch: explainingFetch } });
