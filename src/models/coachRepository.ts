/** Conversations with the AI coach, the figures sent with a question, and match summaries. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { askGemini } from "@/models/insightRepository";
import { mentionedPlayers, mentionedTeams } from "@/services/coach";

function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

export const conversationsQuery = queryOptions({
  queryKey: ["coach", "conversations"],
  queryFn: async () =>
    unwrap(
      await supabase
        .from("ai_conversations")
        .select("id, title")
        .order("created_at", { ascending: false })
        .limit(30),
    )!,
});

export function messagesQuery(conversationId: string) {
  return queryOptions({
    queryKey: ["coach", "messages", conversationId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("ai_messages")
          .select("id, role, content")
          .eq("conversation_id", conversationId)
          .order("created_at"),
      )!,
  });
}

export async function deleteConversation(id: string) {
  unwrap(await supabase.from("ai_conversations").delete().eq("id", id));
}

/** Real figures relevant to the question: team records plus anyone named in it. */
async function buildContext(question: string) {
  const teams = unwrap(await supabase.from("teams").select("id, name").eq("is_tracked", true))!;
  const players = unwrap(
    await supabase
      .from("players")
      .select("id, full_name, role")
      .in(
        "team_id",
        teams.map((t) => t.id),
      )
      .limit(1000),
  )!;
  const namedPlayers = mentionedPlayers(question, players);
  const namedTeams = mentionedTeams(question, teams).slice(0, 2);

  const records = unwrap(await supabase.from("team_stats").select("*"))!;
  const stats = namedPlayers.length
    ? unwrap(
        await supabase
          .from("player_stats")
          .select("*")
          .in(
            "player_id",
            namedPlayers.map((p) => p.id),
          ),
      )!
    : [];
  const leaders = [];
  for (const team of namedTeams) {
    for (const by of ["runs", "wickets"] as const) {
      const rows = unwrap(
        await supabase
          .from("player_leaderboard")
          .select("full_name, format, matches, runs, batting_avg, strike_rate, wickets, economy")
          .eq("team_id", team.id)
          .order(by, { ascending: false })
          .limit(8),
      )!;
      leaders.push({ team: team.name, mostBy: by, rows });
    }
  }

  return {
    period: "International matches in the last three years. t20 means T20 internationals.",
    teamRecords: records.flatMap((r) => {
      const team = teams.find((t) => t.id === r.team_id);
      return team ? [{ ...r, team_id: undefined, team: team.name }] : [];
    }),
    players: namedPlayers.map((p) => ({
      name: p.full_name,
      role: p.role,
      figures: stats
        .filter((s) => s.player_id === p.id)
        .map((s) => ({ ...s, id: undefined, player_id: undefined })),
    })),
    teamLeaders: leaders,
  };
}

/** Asks Gemini, then stores both sides of the exchange. Returns the conversation id. */
export async function sendMessage(input: {
  conversationId: string | null;
  question: string;
  history: { role: string; content: string }[];
}) {
  const context = await buildContext(input.question);
  const answer = await askGemini("chat", {
    question: input.question,
    history: input.history.slice(-6).map((m) => ({ ...m, content: m.content.slice(0, 1500) })),
    context,
  });
  let id = input.conversationId;
  if (!id) {
    id = unwrap(
      await supabase
        .from("ai_conversations")
        .insert({ title: input.question.slice(0, 60) })
        .select("id")
        .single(),
    )!.id;
  }
  const now = Date.now();
  unwrap(
    await supabase.from("ai_messages").insert([
      {
        conversation_id: id,
        role: "user",
        content: input.question,
        created_at: new Date(now).toISOString(),
      },
      {
        conversation_id: id,
        role: "assistant",
        content: answer.text,
        created_at: new Date(now + 1).toISOString(),
      },
    ]),
  );
  return id;
}

export function summaryQuery(matchId: string) {
  return queryOptions({
    queryKey: ["coach", "summary", matchId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("match_summaries")
          .select("content, model_version")
          .eq("match_id", matchId)
          .order("created_at", { ascending: false })
          .limit(1),
      )![0] ?? null,
  });
}

export async function createSummary(input: { matchId: string; data: unknown }) {
  const answer = await askGemini("summary", input.data);
  unwrap(
    await supabase
      .from("match_summaries")
      .insert({ match_id: input.matchId, content: answer.text, model_version: answer.model }),
  );
}
