import { Card } from "@/components/ui/card";
import { percent } from "@/lib/metrics";
import type { FineTunedCard } from "@/lib/resources/insights";

function Bar({ value, strong }: { value: number; strong?: boolean }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div
        className={
          strong ? "h-full rounded-full bg-primary" : "h-full rounded-full bg-muted-foreground/40"
        }
        style={{ width: `${Math.max(2, value * 100)}%` }}
      />
    </div>
  );
}

export function ModelScenarios({ scenarios }: { scenarios: FineTunedCard["scenarios"] }) {
  const rows = scenarios
    .filter((s) => s.base_tool != null && s.tuned_tool != null)
    .sort((a, b) => b.tuned_tool! - b.base_tool! - (a.tuned_tool! - a.base_tool!));

  return (
    <Card className="flex flex-col gap-3 p-5">
      <div>
        <h3 className="font-bold text-ink">Qué aprendió, por escenario</h3>
        <p className="text-sm text-muted-foreground">
          Tool correcta en la prueba: base (gris) contra ajustado (rojo), ordenado por mejora.
        </p>
      </div>
      <ul className="scrollbar-thin flex max-h-80 flex-col gap-3 overflow-y-auto pr-2">
        {rows.map((s) => (
          <li key={s.key} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate font-medium text-ink">{s.label}</span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {percent(s.base_tool)} →{" "}
                <strong className="text-ink">{percent(s.tuned_tool)}</strong>
                {" · "}
                {s.train_examples} ej.
              </span>
            </div>
            <Bar value={s.base_tool!} />
            <Bar value={s.tuned_tool!} strong />
          </li>
        ))}
      </ul>
    </Card>
  );
}
