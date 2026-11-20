import { useState } from "react";

import { SidePanel } from "@/components/feedback/side-panel";
import { FloorSwitcher } from "@/components/floor/floor-switcher";
import { ALL_FLOORS, FloorView, type FloorMode } from "@/components/floor/floor-view";
import { FloorLegend } from "@/features/waiter/components/floor-legend";
import { TableCard } from "@/features/waiter/components/table-card";
import { tableLook } from "@/features/waiter/lib/table-look";
import { TABLE_STATE_LABEL, type TableStatus } from "@/features/waiter/lib/table-status";
import { useFloor, type Table } from "@/lib/resources/tables";

interface FloorPlanViewProps {
  tables: Table[];
  statusOf: (tableId: string) => TableStatus;
}

export function FloorPlanView({ tables, statusOf }: FloorPlanViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const floor = useFloor().data;
  const floors = floor?.floors ?? [];
  const [shown, setShown] = useState<string | null>(null);
  const [mode, setMode] = useState<FloorMode>("2d");
  const visible = shown ?? floors[0]?.id ?? ALL_FLOORS;
  const selected = tables.find((t) => t.id === selectedId);
  const summary = tables
    .map((t) => `Mesa ${t.number}: ${TABLE_STATE_LABEL[statusOf(t.id).state]}`)
    .join(", ");

  return (
    <div className="flex flex-col gap-3">
      <FloorSwitcher
        floors={floors}
        floor={visible}
        mode={mode}
        onFloor={setShown}
        onMode={setMode}
      />
      <FloorLegend />
      <FloorView
        floors={floors}
        floor={visible}
        mode={mode}
        tables={tables}
        elements={floor?.elements ?? []}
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
