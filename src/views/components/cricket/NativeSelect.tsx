import type { SelectHTMLAttributes } from "react";

/** A labelled native select, which is the easiest control to use on a phone. */
export function NativeSelect({
  label,
  options,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <select
        {...props}
        className="h-10 w-full rounded-md border border-input bg-background px-2 disabled:opacity-50"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
