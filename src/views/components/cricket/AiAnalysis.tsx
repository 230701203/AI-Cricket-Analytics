import { useMutation } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { Button } from "@/views/components/ui/button";
import { askAi } from "@/models/insightRepository";

/** A button that asks the AI to explain the figures on screen. Give it a key per selection. */
export function useAiAnalysis(task: "matchup" | "pitch" | "training" | "auction") {
  return useMutation({ mutationFn: (data: unknown) => askAi(task, data) });
}

export function AiAnalysis({
  analysis,
  data,
}: {
  analysis: ReturnType<typeof useAiAnalysis>;
  data: unknown;
}) {
  return (
    <section className="panel mt-4 space-y-3 p-4">
      <h2 className="font-display text-lg font-semibold">AI analysis</h2>
      {analysis.data ? (
        <>
          <p className="whitespace-pre-wrap text-sm">{analysis.data.text}</p>
          <p className="text-xs text-muted-foreground">
            Written by AI from the figures above. Check it before relying on it.
          </p>
        </>
      ) : null}
      {analysis.error ? (
        <p role="alert" className="text-sm text-destructive">
          {analysis.error.message}
        </p>
      ) : null}
      <Button disabled={!data || analysis.isPending} onClick={() => analysis.mutate(data)}>
        <Sparkles className="mr-1.5 size-4" />
        {analysis.isPending ? "Analysing…" : analysis.data ? "Analyse again" : "Explain with AI"}
      </Button>
    </section>
  );
}
