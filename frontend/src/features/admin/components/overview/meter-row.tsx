import { cn } from "@/lib/utils";

interface MeterRowProps {
  label: string;
  value: number;
  max: number;
  display: string;
  muted?: boolean;
}

// Barra horizontal simple para comparar cantidades dentro de una tarjeta
export function MeterRow({ label, value, max, display, muted }: MeterRowProps) {
  const width = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="truncate text-muted-foreground">{label}</span>
        <span className="font-semibold text-ink tabular-nums">{display}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", muted ? "bg-muted-foreground/40" : "bg-primary")}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
