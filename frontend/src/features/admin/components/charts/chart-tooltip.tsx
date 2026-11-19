import type { ReactNode } from "react";

interface ChartTooltipProps {
  active?: boolean;
  title?: ReactNode;
  rows: { label: string; value: string }[];
}

export function ChartTooltip({ active, title, rows }: ChartTooltipProps) {
  if (!active) return null;
  return (
    <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-card">
      {title && <div className="mb-1 font-bold text-ink">{title}</div>}
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between gap-4 text-muted-foreground">
          <span>{row.label}</span>
          <span className="font-semibold text-ink">{row.value}</span>
        </div>
      ))}
    </div>
  );
}
