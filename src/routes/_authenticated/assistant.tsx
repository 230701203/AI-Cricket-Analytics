import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { Button } from "@/views/components/ui/button";
import { Input } from "@/views/components/ui/input";
import {
  conversationsQuery,
  deleteConversation,
  messagesQuery,
  sendMessage,
} from "@/models/coachRepository";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({ meta: [{ title: "AI Coach — CrickIQ" }] }),
  component: AssistantPage,
});

const IDEAS = [
  "How has Kohli performed in ODIs?",
  "Compare India and Australia in T20Is",
  "Suggest a death bowling practice session",
];

function AssistantPage() {
  const queryClient = useQueryClient();
  const conversations = useQuery(conversationsQuery);
  const [active, setActive] = useState<string | null>(null);
  const [text, setText] = useState("");
  const messages = useQuery({ ...messagesQuery(active ?? ""), enabled: Boolean(active) });
  const history = active ? (messages.data ?? []) : [];

  const send = useMutation({
    mutationFn: sendMessage,
    onSuccess: async (id) => {
      setActive(id);
      setText("");
      await queryClient.invalidateQueries({ queryKey: ["coach"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: deleteConversation,
    onSuccess: async () => {
      setActive(null);
      await queryClient.invalidateQueries({ queryKey: ["coach"] });
    },
    onError: (e) => toast.error(e.message),
  });

  function ask(question: string) {
    if (!question.trim() || send.isPending) return;
    send.mutate({ conversationId: active, question: question.trim(), history });
  }

  return (
    <AppShell title="AI Coach" subtitle="Ask about teams, players, tactics or training.">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <NativeSelect
            label="Conversation"
            value={active ?? ""}
            onChange={(e) => setActive(e.target.value || null)}
            options={[
              { value: "", label: "New conversation" },
              ...(conversations.data ?? []).map((c) => ({ value: c.id, label: c.title })),
            ]}
          />
        </div>
        {active ? (
          <Button
            variant="ghost"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm("Delete this conversation?")) remove.mutate(active);
            }}
          >
            Delete
          </Button>
        ) : null}
      </div>
      <SectionState query={conversations} empty={false} />
      {active ? <SectionState query={messages} empty={false} /> : null}

      <div className="mt-4 space-y-3" aria-live="polite">
        {history.map((m) => (
          <div
            key={m.id}
            className={`whitespace-pre-wrap rounded-xl p-3 text-sm ${
              m.role === "user" ? "ml-8 bg-primary/15" : "panel mr-4"
            }`}
          >
            {m.content}
          </div>
        ))}
        {send.isPending ? (
          <p className="text-sm text-muted-foreground">The coach is thinking…</p>
        ) : null}
        {send.error ? (
          <p role="alert" className="text-sm text-destructive">
            {send.error.message}
          </p>
        ) : null}
      </div>

      {!active ? (
        <div className="mt-3 flex flex-col items-start gap-2">
          {IDEAS.map((idea) => (
            <Button key={idea} variant="secondary" size="sm" onClick={() => ask(idea)}>
              {idea}
            </Button>
          ))}
        </div>
      ) : null}

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          ask(text);
        }}
      >
        <Input
          aria-label="Your question"
          placeholder="Ask the coach…"
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" disabled={send.isPending || !text.trim()}>
          Send
        </Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">
        Answers are written by AI and can be wrong. It is given figures only for teams and players
        you name.
      </p>
    </AppShell>
  );
}
