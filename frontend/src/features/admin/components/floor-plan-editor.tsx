import { useEffect, useState } from "react";
import { toast } from "sonner";

import { FloorSwitcher } from "@/components/floor/floor-switcher";
import { ALL_FLOORS, FloorView, type FloorMode } from "@/components/floor/floor-view";
import { useSaveFloor } from "@/features/admin/api";
import { FloorActions } from "@/features/admin/components/floor-actions";
import { FloorInspector } from "@/features/admin/components/floor-inspector";
import { FloorToolbar } from "@/features/admin/components/floor-toolbar";
import {
  addElement,
  addFloor,
  addTable,
  duplicateItem,
  duplicatedNumbers,
  removeFloor,
  removeItem,
  renameFloor,
  toPayload,
  updateItem,
  type FloorDraft,
} from "@/features/admin/lib/floor-draft";
import { applyProposals, proposalSummary } from "@/features/admin/lib/layout-proposals";

export function FloorPlanEditor({ floor: saved }: { floor: FloorDraft }) {
  const [draft, setDraft] = useState(saved);
  const [floor, setFloor] = useState(saved.floors[0].id);
  const [mode, setMode] = useState<FloorMode>("2d");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const save = useSaveFloor();
  const target = floor === ALL_FLOORS ? draft.floors[0].id : floor;
  const level = draft.floors.find((f) => f.id === floor);
  const selected = [...draft.tables, ...draft.elements].find((i) => i.id === selectedId);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const repeated = duplicatedNumbers(draft.tables);

  const select = ([next, id]: [FloorDraft, string]) => {
    setDraft(next);
    setSelectedId(id);
  };

  // Suprimir quita lo elegido, salvo mientras se escribe en el inspector
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement).closest("input, textarea");
      if (selectedId && !typing && (event.key === "Delete" || event.key === "Backspace")) {
        setDraft((current) => removeItem(current, selectedId));
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  return (
    <div className="flex flex-col gap-4">
      <FloorToolbar
        dirty={dirty}
        saving={save.isPending}
        invalid={repeated.length > 0}
        onAddTable={(preset) => select(addTable(draft, preset, target))}
        onAddElement={(kind) => select(addElement(draft, kind, target))}
        onPropose={(proposals) => {
          const onTarget = draft.tables.filter(
            (t) => (t.floor_id ?? draft.floors[0].id) === target,
          );
          const applied = applyProposals(onTarget, proposals);
          let next = draft;
          for (const t of applied.tables) next = updateItem(next, t.id, t);
          for (const extra of applied.extra) {
            const [withTable, id] = addTable(next, { label: "", seats: 4, ...extra }, target);
            next = updateItem(withTable, id, { pos_x: extra.pos_x, pos_y: extra.pos_y });
          }
          setDraft(next);
          setSelectedId(null);
          toast.success(`${proposals.length} mesas detectadas`, {
            description: proposalSummary(applied),
          });
        }}
        onDiscard={() => {
          setDraft(saved);
          setSelectedId(null);
        }}
        onSave={() => save.mutate(toPayload(draft))}
      />
      <FloorSwitcher
        floors={draft.floors}
        floor={floor}
        mode={mode}
        onFloor={setFloor}
        onMode={setMode}
      >
        <FloorActions
          floor={level}
          onAdd={() => {
            const [next, id] = addFloor(draft);
            setDraft(next);
            setFloor(id);
          }}
          onRename={(name) => level && setDraft(renameFloor(draft, level.id, name))}
          onRemove={() => {
            const next = level && removeFloor(draft, level.id);
            if (!next) {
              toast.error("No se puede quitar", {
                description: "Mueve o quita sus mesas antes; siempre debe quedar un piso.",
              });
              return;
            }
            setDraft(next);
            setFloor(next.floors[0].id);
          }}
        />
      </FloorSwitcher>
      <p className="text-sm text-muted-foreground">
        {dirty && (
          <span className="font-medium text-primary-600">Tienes cambios sin guardar. </span>
        )}
        {mode === "2d"
          ? "Arrastra para mover, usa las esquinas para el tamaño y el círculo superior para girar."
          : "Gira la cámara con el mouse o dos dedos; con un solo piso a la vista puedes arrastrar las mesas."}
        {repeated.length > 0 && (
          <span className="text-danger"> Números repetidos: {repeated.join(", ")}.</span>
        )}
      </p>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <FloorView
          editable
          floors={draft.floors}
          tables={draft.tables}
          elements={draft.elements}
          floor={floor}
          mode={mode}
          label={`Plano con ${draft.tables.length} mesas`}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onChange={(id, patch) => setDraft((current) => updateItem(current, id, patch))}
        />
        {selected ? (
          <FloorInspector
            key={selected.id}
            item={selected}
            floors={draft.floors}
            repeatedNumber={"number" in selected && repeated.includes(selected.number)}
            onChange={(patch) => setDraft((current) => updateItem(current, selected.id, patch))}
            onDuplicate={() => select(duplicateItem(draft, selected.id))}
            onRemove={() => {
              setDraft((current) => removeItem(current, selected.id));
              setSelectedId(null);
            }}
          />
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            Elige una mesa o un elemento para cambiar sus sillas, número, forma, zona, piso, tamaño
            o giro. Agrega mesas, elementos (barra, paredes, escalera…) y pisos con los botones de
            arriba. Al guardar, el mozo ve el plano nuevo.
          </div>
        )}
      </div>
    </div>
  );
}
