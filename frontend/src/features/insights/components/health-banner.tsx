import { TriangleAlert } from "lucide-react";

import type { InsightsSummary } from "@/lib/resources/insights";
import { healthWarning } from "@/features/insights/lib/format";

export function HealthBanner({ health }: { health: InsightsSummary["health"] }) {
  const warning = healthWarning(health);
  if (!warning) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-ink"
    >
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-danger" />
      <div>
        <p className="font-bold">El asistente no está respondiendo</p>
        <p className="text-muted-foreground">{warning}</p>
      </div>
    </div>
  );
}
