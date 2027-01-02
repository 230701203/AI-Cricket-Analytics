import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { askAi } from "@/models/insightRepository";
import {
  addGameMatch,
  deleteGameMatch,
  gameMatchesQuery,
  gameProfileQuery,
  gameQuestionsQuery,
  saveGameProfile,
  saveGameQuestion,
  type GameProfileInput,
} from "@/models/myGameRepository";
import { summarise } from "@/services/myGame";

export function useMyGame() {
  const client = useQueryClient();
  const profile = useQuery(gameProfileQuery);
  const matches = useQuery(gameMatchesQuery);
  const questions = useQuery(gameQuestionsQuery);
  const refresh = () => client.invalidateQueries({ queryKey: ["myGame"] });
  const onError = (e: Error) => toast.error(e.message);

  const saveProfile = useMutation({
    mutationFn: (values: GameProfileInput) => saveGameProfile(values),
    onSuccess: async () => {
      await refresh();
      toast.success("Details saved");
    },
    onError: () => toast.error("Could not save. Check the numbers are realistic."),
  });

  const addMatch = useMutation({
    mutationFn: addGameMatch,
    onSuccess: async () => {
      await refresh();
      toast.success("Match added");
    },
    onError: () => toast.error("Could not add the match. Check the numbers are realistic."),
  });

  const removeMatch = useMutation({ mutationFn: deleteGameMatch, onSuccess: refresh, onError });

  const ask = useMutation({
    mutationFn: async (question: string) => {
      const p = profile.data;
      if (!p) throw new Error("Save your details first, so the advice fits you");
      // The name and account are left out: the coach does not need them.
      const { created_by: _owner, name: _name, updated_at: _when, ...details } = p;
      const rows = matches.data ?? [];
      const { text } = await askAi("mygame", {
        question,
        profile: details,
        totals: summarise(rows),
        matches: rows
          .slice(0, 10)
          .map(({ id: _id, created_by: _by, created_at: _at, opponent: _opp, ...m }) => m),
        history: (questions.data ?? [])
          .slice(0, 3)
          .reverse()
          .map((q) => ({ question: q.question, answer: q.answer.slice(0, 1200) })),
      });
      await saveGameQuestion(question, text);
    },
    onSuccess: refresh,
    onError,
  });

  return { profile, matches, questions, saveProfile, addMatch, removeMatch, ask };
}
