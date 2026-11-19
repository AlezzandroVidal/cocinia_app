import { Circle, RotateCcw, Save, Square } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { FloorPlan } from "@/components/floor/floor-plan";
import type { TablePatch } from "@/components/floor/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSaveLayout } from "@/features/admin/api";
import { LayoutPhotoButton } from "@/features/admin/components/layout-photo-button";
import {
  applyProposals,
  proposalSummary,
  type ProposedTable,
} from "@/features/admin/lib/layout-proposals";
import type { Table } from "@/lib/resources/tables";

export function FloorPlanEditor({ tables }: { tables: Table[] }) {
  const [draft, setDraft] = useState(tables);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const save = useSaveLayout();
  const selected = draft.find((t) => t.id === selectedId);
  const dirty = JSON.stringify(draft) !== JSON.stringify(tables);

  const update = (id: string, patch: TablePatch) =>
    setDraft((current) => current.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const setShape = (shape: Table["shape"]) => {
    if (!selected) return;
    const side = Math.max(selected.width, selected.height);
    update(selected.id, shape === "round" ? { shape, width: side, height: side } : { shape });
  };

  const propose = (proposals: ProposedTable[]) => {
    const applied = applyProposals(draft, proposals);
    setDraft(applied.tables);
    setSelectedId(null);
    toast.success(`${proposals.length} mesas detectadas`, {
      description: proposalSummary(applied),
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center gap-3 p-3">
        <div className="min-w-40 flex-1 text-sm">
          {selected ? (
            <span className="font-bold text-ink">
              Mesa {selected.number} · {selected.seats} asientos
            </span>
          ) : (
            <span className="text-muted-foreground">
              Toca una mesa para moverla o cambiar su tamaño.
            </span>
          )}
        </div>
        <div
          className="flex gap-1 rounded-full border p-1"
          role="group"
          aria-label="Forma de la mesa"
        >
          <Button
            size="sm"
            variant={selected?.shape === "square" ? "soft" : "ghost"}
            disabled={!selected}
            onClick={() => setShape("square")}
          >
            <Square />
            Cuadrada
          </Button>
          <Button
            size="sm"
            variant={selected?.shape === "round" ? "soft" : "ghost"}
            disabled={!selected}
            onClick={() => setShape("round")}
          >
            <Circle />
            Redonda
          </Button>
        </div>
        <LayoutPhotoButton onPropose={propose} />
        <Button variant="ghost" disabled={!dirty} onClick={() => setDraft(tables)}>
          <RotateCcw />
          Descartar
        </Button>
        <Button
          disabled={!dirty || save.isPending}
          onClick={() =>
            save.mutate(
              draft.map(({ id, pos_x, pos_y, width, height, shape }) => ({
                id,
                pos_x,
                pos_y,
                width,
                height,
                shape,
              })),
            )
          }
        >
          <Save />
          Guardar plano
        </Button>
      </Card>
      {dirty && <p className="text-sm font-medium text-primary-600">Tienes cambios sin guardar.</p>}
      <FloorPlan
        editable
        tables={draft}
        label={`Plano del salón con ${draft.length} mesas`}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onChange={update}
      />
    </div>
  );
}
