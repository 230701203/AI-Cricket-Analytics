import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent, type ReactNode } from "react";

import { useMyGame } from "@/controllers/useMyGame";
import type { GameProfile, GameProfileInput } from "@/models/myGameRepository";
import { oversToBalls, summarise } from "@/services/myGame";
import { SectionState } from "@/views/components/cricket/Analytics";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { StatCard } from "@/views/components/cricket/StatCard";
import { AppShell } from "@/views/components/layout/AppShell";
import { Button } from "@/views/components/ui/button";
import { Input } from "@/views/components/ui/input";

export const Route = createFileRoute("/_authenticated/my-game")({
  head: () => ({ meta: [{ title: "My game — CrickIQ" }] }),
  component: MyGamePage,
});

const choose = (values: string[]) => [
  { value: "", label: "Choose…" },
  ...values.map((v) => ({ value: v, label: v })),
];

function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Input {...props} />
    </label>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel space-y-3 p-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** A number box's value, or null when left empty. */
const num = (form: FormData, key: string) => {
  const value = String(form.get(key) ?? "").trim();
  return value === "" ? null : Number(value);
};
const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function DetailsForm({
  saved,
  saving,
  onSave,
}: {
  saved: GameProfile | null;
  saving: boolean;
  onSave: (values: GameProfileInput) => void;
}) {
  const [kind, setKind] = useState(saved?.kind ?? "player");
  const team = kind === "team";

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    onSave({
      kind,
      name: str(f, "name"),
      level: str(f, "level"),
      goals: str(f, "goals"),
      age: num(f, "age"),
      height_cm: team ? null : num(f, "height"),
      weight_kg: team ? null : num(f, "weight"),
      squad_size: team ? num(f, "squad") : null,
      role: team ? "" : str(f, "role"),
      batting_style: team ? "" : str(f, "batting"),
      bowling_style: team ? "" : str(f, "bowling"),
    });
  }

  const number = (
    name: string,
    label: string,
    value: number | null | undefined,
    min: number,
    max: number,
  ) => (
    <Field
      label={label}
      name={name}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      defaultValue={value ?? ""}
    />
  );
  const select = (name: string, label: string, value: string | undefined, values: string[]) => (
    <NativeSelect name={name} label={label} defaultValue={value ?? ""} options={choose(values)} />
  );

  return (
    <form onSubmit={submit} className="space-y-3">
      <NativeSelect
        label="These details are for"
        value={kind}
        onChange={(e) => setKind(e.target.value)}
        options={[
          { value: "player", label: "Me, a player" },
          { value: "team", label: "My team" },
        ]}
      />
      <Field
        label={team ? "Team name" : "Your name"}
        name="name"
        required
        maxLength={80}
        defaultValue={saved?.name ?? ""}
      />
      <div className="grid grid-cols-2 gap-3">
        {number("age", team ? "Average age" : "Age", saved?.age, 5, 90)}
        {team ? (
          number("squad", "Squad size", saved?.squad_size, 2, 40)
        ) : (
          <>
            {number("height", "Height (cm)", saved?.height_cm, 80, 230)}
            {number("weight", "Weight (kg)", saved?.weight_kg, 15, 200)}
          </>
        )}
        {select("level", "Level", saved?.level, [
          "Beginner",
          "Gully or tennis ball",
          "School",
          "College",
          "Club",
          "District or higher",
        ])}
        {team ? null : (
          <>
            {select("role", "Playing role", saved?.role, [
              "Batter",
              "Bowler",
              "All-rounder",
              "Wicketkeeper",
            ])}
            {select("batting", "Batting", saved?.batting_style, ["Right-handed", "Left-handed"])}
            {select("bowling", "Bowling", saved?.bowling_style, [
              "Right-arm pace",
              "Left-arm pace",
              "Off spin",
              "Leg spin",
              "Left-arm spin",
              "None",
            ])}
          </>
        )}
      </div>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">
          {team ? "What the team wants to improve" : "What you want to improve"}
        </span>
        <textarea
          name="goals"
          maxLength={500}
          rows={3}
          defaultValue={saved?.goals ?? ""}
          className="w-full rounded-md border border-input bg-background p-2"
        />
      </label>
      <Button type="submit" className="w-full" disabled={saving}>
        {saving ? "Saving…" : "Save details"}
      </Button>
    </form>
  );
}

function MyGamePage() {
  const { profile, matches, questions, saveProfile, addMatch, removeMatch, ask } = useMyGame();
  const [question, setQuestion] = useState("");
  const team = profile.data?.kind === "team";
  const rows = matches.data ?? [];
  const totals = summarise(rows);

  function submitMatch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const overs = str(f, "overs");
    const balls = overs ? oversToBalls(overs) : null;
    addMatch.mutate(
      {
        played_on: str(f, "date"),
        opponent: str(f, "opponent"),
        result: str(f, "result"),
        runs: num(f, "runs"),
        balls_faced: num(f, "balls"),
        was_out: f.get("out") === "on",
        balls_bowled: balls,
        runs_conceded: num(f, "conceded"),
        wickets: num(f, "wickets"),
        catches: num(f, "catches"),
        notes: str(f, "notes"),
      },
      { onSuccess: () => form.reset() },
    );
  }

  const count = (name: string, label: string) => (
    <Field label={label} name={name} type="number" inputMode="numeric" min={0} />
  );

  return (
    <AppShell title="My game" subtitle="Your details, your matches and a coach to ask">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={profile.data ? "Your details" : "Start with your details"}>
          <SectionState query={profile} empty={false} />
          {profile.isSuccess ? (
            <DetailsForm
              saved={profile.data}
              saving={saveProfile.isPending}
              onSave={(v) => saveProfile.mutate(v)}
            />
          ) : null}
        </Card>

        <Card title="Ask the coach">
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              ask.mutate(question.trim(), { onSuccess: () => setQuestion("") });
            }}
          >
            <label className="block space-y-1 text-sm">
              <span className="text-muted-foreground">Your doubt</span>
              <textarea
                required
                maxLength={500}
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="For example: how do I stop getting bowled by yorkers?"
                className="w-full rounded-md border border-input bg-background p-2"
              />
            </label>
            <Button type="submit" className="w-full" disabled={ask.isPending || !profile.data}>
              {ask.isPending ? "Thinking…" : "Ask"}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground">
            {profile.data
              ? "The answer uses your saved details and recent matches. It is AI advice and can be wrong."
              : "Save your details first, so the advice fits you."}
          </p>
          <SectionState query={questions} empty={false} />
          <ul className="space-y-3">
            {questions.data?.map((q) => (
              <li key={q.id} className="border-t border-border pt-3 text-sm">
                <p className="font-semibold">{q.question}</p>
                <p className="mt-1 whitespace-pre-line">{q.answer}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Add a match">
          <form onSubmit={submitMatch} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Match date" name="date" type="date" required />
              <Field label="Opponent" name="opponent" maxLength={80} />
              <NativeSelect
                name="result"
                label="Result"
                options={choose(["won", "lost", "tied", "no result"])}
              />
              {count("runs", team ? "Team runs" : "Runs")}
              {count("balls", "Balls faced")}
              <Field
                label="Overs bowled"
                name="overs"
                inputMode="decimal"
                pattern="\d{1,3}(\.[0-5])?"
              />
              {count("conceded", "Runs given")}
              {count("wickets", "Wickets")}
              {count("catches", "Catches")}
              {team ? null : (
                <label className="flex min-h-11 items-center gap-2 self-end text-sm">
                  <input type="checkbox" name="out" /> I got out
                </label>
              )}
            </div>
            <Field label="Notes (how you got out, what went wrong)" name="notes" maxLength={300} />
            <Button type="submit" className="w-full" disabled={addMatch.isPending}>
              {addMatch.isPending ? "Adding…" : "Add match"}
            </Button>
          </form>
        </Card>

        <Card title="Your matches">
          <SectionState query={matches} empty={false} />
          {rows.length ? (
            <div className="grid grid-cols-2 gap-2">
              <StatCard label="Matches" value={totals.matches} />
              <StatCard label="Runs" value={totals.runs} />
              <StatCard label="Wickets" value={totals.wickets} />
              {team ? (
                <StatCard
                  label="Win rate"
                  value={totals.winRate === null ? "-" : `${totals.winRate}%`}
                />
              ) : (
                <StatCard label="Batting average" value={totals.average ?? "-"} />
              )}
              <StatCard label="Strike rate" value={totals.strikeRate ?? "-"} />
              <StatCard label="Economy" value={totals.economy ?? "-"} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Add your past matches so the coach can see how you play.
            </p>
          )}
          <ul>
            {rows.map((m) => (
              <li
                key={m.id}
                className="flex items-start justify-between gap-2 border-t border-border py-2 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {m.opponent ? `v ${m.opponent}` : "Match"}
                    {m.result ? `, ${m.result}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(m.played_on).toLocaleDateString()}
                    {m.runs === null ? "" : `, ${m.runs} runs`}
                    {m.wickets === null ? "" : `, ${m.wickets} wickets`}
                  </p>
                  {m.notes ? <p className="text-xs">{m.notes}</p> : null}
                </div>
                <Button variant="ghost" size="sm" onClick={() => removeMatch.mutate(m.id)}>
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </AppShell>
  );
}
