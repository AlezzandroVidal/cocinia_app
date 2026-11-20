import { Copy, Minus, Plus, RotateCcw, RotateCw, Trash2 } from "lucide-react";

import type { FloorElement, FloorLevel, FloorTable } from "@/components/floor/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field, Pills } from "@/features/admin/components/inspector-fields";
import { rotate } from "@/features/admin/lib/floor-draft";
import { ELEMENTS } from "@/lib/floor/elements";

type Item = FloorTable | FloorElement;
type Patch = Partial<FloorTable> & Partial<FloorElement>;

interface FloorInspectorProps {
  item: Item;
  floors: FloorLevel[];
  repeatedNumber: boolean;
  onChange: (patch: Patch) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

const size = (value: string, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number(value) || min)));

export function FloorInspector({ item, floors, repeatedNumber, ...actions }: FloorInspectorProps) {
  const table = "number" in item ? item : null;
  const element = table ? null : (item as FloorElement);
  const set = actions.onChange;

  return (
    <Card className="flex flex-col gap-4 p-4">
      <h2 className="font-bold text-ink">
        {table ? `Mesa ${table.number}` : ELEMENTS[element!.kind].label}
      </h2>
      {table && (
        <>
          <Field label="Número">
            <Input
              type="number"
              min={1}
              max={999}
              value={table.number}
              aria-invalid={repeatedNumber}
              onChange={(e) => set({ number: size(e.target.value, 1, 999) })}
            />
            {repeatedNumber && <p className="text-xs text-danger">Otra mesa ya usa este número.</p>}
          </Field>
          <Field label="Sillas">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="Quitar silla"
                disabled={table.seats <= 1}
                onClick={() => set({ seats: table.seats - 1 })}
              >
                <Minus />
              </Button>
              <span className="w-8 text-center text-lg font-extrabold text-ink tabular-nums">
                {table.seats}
              </span>
              <Button
                variant="outline"
                size="icon"
                aria-label="Agregar silla"
                disabled={table.seats >= 20}
                onClick={() => set({ seats: table.seats + 1 })}
              >
                <Plus />
              </Button>
            </div>
          </Field>
          <Field label="Forma">
            <Pills
              value={table.shape}
              options={[
                ["square", "Cuadrada"],
                ["round", "Redonda"],
              ]}
              onChange={(shape) => {
                const side = Math.max(table.width, table.height);
                set(shape === "round" ? { shape, width: side, height: side } : { shape });
              }}
            />
          </Field>
          <Field label="Zona">
            <Pills
              value={table.area ?? "indoor"}
              options={[
                ["indoor", "Salón"],
                ["terrace", "Terraza"],
              ]}
              onChange={(area) => set({ area })}
            />
          </Field>
        </>
      )}
      {element && (
        <Field label="Etiqueta">
          <Input
            maxLength={40}
            value={element.label ?? ""}
            placeholder={ELEMENTS[element.kind].label}
            onChange={(e) => set({ label: e.target.value })}
          />
        </Field>
      )}
      {floors.length > 1 && (
        <Field label="Piso">
          <Pills
            value={item.floor_id ?? floors[0].id}
            options={floors.map((f) => [f.id, f.name])}
            onChange={(floor_id) => set({ floor_id })}
          />
        </Field>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Field label="Ancho">
          <Input
            type="number"
            value={item.width}
            onChange={(e) =>
              set({ width: size(e.target.value, table ? 40 : 10, table ? 400 : 1000) })
            }
          />
        </Field>
        <Field label="Alto">
          <Input
            type="number"
            value={item.height}
            onChange={(e) =>
              set({ height: size(e.target.value, table ? 40 : 10, table ? 400 : 700) })
            }
          />
        </Field>
      </div>
      <Field label={`Giro · ${item.rotation ?? 0}°`}>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Girar a la izquierda"
            onClick={() => set({ rotation: rotate(item.rotation, -15) })}
          >
            <RotateCcw />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Girar a la derecha"
            onClick={() => set({ rotation: rotate(item.rotation, 15) })}
          >
            <RotateCw />
          </Button>
          <Button variant="outline" onClick={() => set({ rotation: rotate(item.rotation, 90) })}>
            90°
          </Button>
          <Button variant="ghost" onClick={() => set({ rotation: 0 })}>
            Recto
          </Button>
        </div>
      </Field>
      <div className="flex gap-2 border-t pt-4">
        <Button variant="outline" className="flex-1" onClick={actions.onDuplicate}>
          <Copy />
          Duplicar
        </Button>
        <Button variant="ghost" className="flex-1 hover:text-danger" onClick={actions.onRemove}>
          <Trash2 />
          Quitar
        </Button>
      </div>
    </Card>
  );
}
