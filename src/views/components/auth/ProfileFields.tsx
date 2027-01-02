import type { Details } from "@/models/authSchemas";
import { NativeSelect } from "@/views/components/cricket/NativeSelect";
import { Input } from "@/views/components/ui/input";

const choose = (values: string[]) => [
  { value: "", label: "Choose…" },
  ...values.map((v) => ({ value: v, label: v })),
];

const LEVELS = ["Beginner", "School", "College", "Club", "State", "National", "International"];
const ROLES = ["Batter", "Bowler", "All-rounder", "Wicketkeeper"];
const BATTING = ["Right-handed", "Left-handed"];
const BOWLING = [
  "Right-arm pace",
  "Left-arm pace",
  "Off spin",
  "Leg spin",
  "Left-arm spin",
  "None",
];
const AGE_GROUPS = ["Under 14", "Under 16", "Under 19", "Under 23", "Senior", "Mixed"];

/** The questions about a person, which differ for coaches and players. */
export function ProfileFields({
  value,
  onChange,
}: {
  value: Details;
  onChange: (next: Details) => void;
}) {
  const set = (key: keyof Details) => (e: { target: { value: string } }) =>
    onChange({ ...value, [key]: e.target.value });
  const text = (key: keyof Details, label: string, extra: Record<string, unknown> = {}) => (
    <label className="block space-y-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Input value={value[key]} onChange={set(key)} {...extra} />
    </label>
  );
  const select = (key: keyof Details, label: string, values: string[], required = false) => (
    <NativeSelect
      label={label}
      required={required}
      value={value[key]}
      onChange={set(key)}
      options={choose(values)}
    />
  );
  const coach = value.role === "coach";

  return (
    <>
      <fieldset>
        <legend className="pb-1 text-sm text-muted-foreground">I am a</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["coach", "player"] as const).map((role) => (
            <label
              key={role}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-input text-sm font-medium capitalize has-checked:border-primary has-checked:bg-primary/10 has-checked:text-primary"
            >
              <input
                type="radio"
                name="role"
                required
                checked={value.role === role}
                onChange={() => onChange({ ...value, role })}
              />
              {role}
            </label>
          ))}
        </div>
      </fieldset>
      {text("fullName", "Full name", { required: true, autoComplete: "name" })}
      {text("dateOfBirth", "Date of birth", { required: true, type: "date" })}
      {text("city", "City", { required: true, autoComplete: "address-level2" })}
      {text("organization", "Team / organisation (optional)")}
      {value.role ? (
        <>
          {select("level", coach ? "Level you coach" : "Level you play", LEVELS, true)}
          {text(
            "experienceYears",
            coach ? "Years coaching (optional)" : "Years playing (optional)",
            { type: "number", min: 0, max: 70, inputMode: "numeric" },
          )}
          {coach ? (
            select("ageGroup", "Age group you coach (optional)", AGE_GROUPS)
          ) : (
            <>
              {select("playingRole", "Playing role", ROLES, true)}
              {select("battingStyle", "Batting (optional)", BATTING)}
              {select("bowlingStyle", "Bowling (optional)", BOWLING)}
            </>
          )}
        </>
      ) : null}
    </>
  );
}
