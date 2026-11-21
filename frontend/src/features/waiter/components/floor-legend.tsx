import { TABLE_STATE_LABEL, type TableState } from "@/features/waiter/lib/table-status";
import { cn } from "@/lib/utils";

const SWATCH: Record<TableState, string> = {
  free: "border bg-card",
  occupied: "border border-primary bg-primary-50",
  check: "border-2 border-flame bg-card",
  waiter: "bg-flame",
  bill: "bg-ink",
};

export function FloorLegend() {
  return (
    <ul className="flex flex-wrap gap-4 text-sm text-muted-foreground" aria-label="Leyenda">
      {(Object.keys(SWATCH) as TableState[]).map((state) => (
        <li key={state} className="flex items-center gap-2">
          <span className={cn("size-3.5 rounded-sm", SWATCH[state])} />
          {TABLE_STATE_LABEL[state]}
        </li>
      ))}
    </ul>
  );
}
