import { useState } from "react";

import { SidePanel } from "@/components/feedback/side-panel";
import { FloorPlan } from "@/components/floor/floor-plan";
import { FloorLegend } from "@/features/waiter/components/floor-legend";
import { TableCard } from "@/features/waiter/components/table-card";
import { tableLook } from "@/features/waiter/lib/table-look";
import { TABLE_STATE_LABEL, type TableStatus } from "@/features/waiter/lib/table-status";
import type { Table } from "@/lib/resources/tables";

interface FloorPlanViewProps {
  tables: Table[];
  statusOf: (tableId: string) => TableStatus;
}

export function FloorPlanView({ tables, statusOf }: FloorPlanViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = tables.find((t) => t.id === selectedId);
  const summary = tables
    .map((t) => `Mesa ${t.number}: ${TABLE_STATE_LABEL[statusOf(t.id).state]}`)
    .join(", ");

  return (
    <div className="flex flex-col gap-3">
      <FloorLegend />
      <FloorPlan
        tables={tables}
        label={`Plano del salón. ${summary}`}
        look={(table, theme) => tableLook(statusOf(table.id).state, theme)}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
      <SidePanel
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelectedId(null)}
        title={selected ? `Mesa ${selected.number}` : "Mesa"}
        description={selected ? TABLE_STATE_LABEL[statusOf(selected.id).state] : undefined}
      >
        {selected && <TableCard table={selected} status={statusOf(selected.id)} />}
      </SidePanel>
    </div>
  );
}
