/** The signed-in person's (or guest's) own details, matches and questions. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

type Tables = Database["public"]["Tables"];
export type GameProfile = Tables["game_profiles"]["Row"];
export type GameProfileInput = Tables["game_profiles"]["Insert"];
export type GameMatchRow = Tables["game_matches"]["Row"];
export type GameMatchInput = Tables["game_matches"]["Insert"];

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

/** Row security limits every read here to the owner's rows. */
export const gameProfileQuery = queryOptions({
  queryKey: ["myGame", "profile"],
  queryFn: async () => unwrap(await supabase.from("game_profiles").select("*").maybeSingle()),
});

export const gameMatchesQuery = queryOptions({
  queryKey: ["myGame", "matches"],
  queryFn: async () =>
    unwrap(
      await supabase
        .from("game_matches")
        .select("*")
        .order("played_on", { ascending: false })
        .limit(200),
    )!,
});

export const gameQuestionsQuery = queryOptions({
  queryKey: ["myGame", "questions"],
  queryFn: async () =>
    unwrap(
      await supabase
        .from("game_questions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30),
    )!,
});

export async function saveGameProfile(profile: GameProfileInput) {
  unwrap(
    await supabase
      .from("game_profiles")
      .upsert({ ...profile, updated_at: new Date().toISOString() }),
  );
}

export async function addGameMatch(match: GameMatchInput) {
  unwrap(await supabase.from("game_matches").insert(match));
}

export async function deleteGameMatch(id: string) {
  unwrap(await supabase.from("game_matches").delete().eq("id", id));
}

export async function saveGameQuestion(question: string, answer: string) {
  unwrap(await supabase.from("game_questions").insert({ question, answer: answer.slice(0, 4000) }));
}
