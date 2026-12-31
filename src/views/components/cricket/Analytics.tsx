import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Button } from "@/views/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/views/components/ui/table";
import { FORMAT_LABELS, type Format } from "@/models/teamRepository";

export function FormatTabs({ value, onChange }: { value: Format; onChange: (f: Format) => void }) {
  return (
    <div className="flex gap-2" role="group" aria-label="Match format">
      {(Object.keys(FORMAT_LABELS) as Format[]).map((f) => (
        <Button
          key={f}
          size="sm"
          variant={value === f ? "default" : "secondary"}
          aria-pressed={value === f}
          onClick={() => onChange(f)}
        >
          {FORMAT_LABELS[f]}
        </Button>
      ))}
    </div>
  );
}

/** Says why a section has nothing to show: still loading, failed, or no data. */
export function SectionState({
  query,
  empty,
}: {
  query: { isLoading: boolean; error: Error | null; refetch: () => unknown };
  empty: boolean;
}) {
  if (query.error)
    return (
      <div role="alert" className="space-y-2 py-4 text-sm">
        <p>Could not load this section. {query.error.message}</p>
        <Button size="sm" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  if (query.isLoading) return <p className="py-4 text-sm text-muted-foreground">Loading…</p>;
  if (empty) return <p className="py-4 text-sm text-muted-foreground">No matches to show.</p>;
  return null;
}

export function SimpleBars({
  data,
  dataKey,
  label,
}: {
  data: Array<Record<string, string | number>>;
  dataKey: string;
  label: string;
}) {
  return (
    <div className="mt-3 h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
          <YAxis stroke="var(--muted-foreground)" fontSize={12} width={36} />
          <Tooltip
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              color: "var(--popover-foreground)",
            }}
          />
          <Bar dataKey={dataKey} name={label} fill="var(--primary)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RankTable({
  head,
  rows,
}: {
  head: string[];
  rows: { key: string; name: string; sub?: string; cells: (string | number)[] }[];
}) {
  if (rows.length === 0) return null;
  return (
    <div className="mt-3 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Player</TableHead>
            {head.map((h) => (
              <TableHead key={h} className="text-right">
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.key}>
              <TableCell>
                <div className="font-semibold">{r.name}</div>
                <div className="text-xs text-muted-foreground">{r.sub}</div>
              </TableCell>
              {r.cells.map((c, i) => (
                <TableCell key={i} className="text-right">
                  {c}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
