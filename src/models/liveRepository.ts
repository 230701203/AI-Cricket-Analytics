/** Current matches, served by the `live` Edge Function. */
import { queryOptions } from "@tanstack/react-query";
import { FunctionRegion, FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import type { LiveMatch } from "../../supabase/functions/live/matches";

export const liveMatchesQuery = queryOptions({
  queryKey: ["live"],
  queryFn: async () => {
    const res = await supabase.functions.invoke<{
      matches: LiveMatch[];
      fetchedAt: string | null;
      error: string | null;
    }>("live", {
      body: {},
      // CricketData reset the connection from the Mumbai region, so run elsewhere.
      region: FunctionRegion.UsEast1,
    });
    if (res.error) {
      const detail =
        res.error instanceof FunctionsHttpError
          ? await res.error.context.json().catch(() => null)
          : null;
      throw new Error(detail?.error ?? "Could not reach the live score service.");
    }
    return res.data!;
  },
  refetchInterval: 5 * 60_000,
  retry: false,
});
