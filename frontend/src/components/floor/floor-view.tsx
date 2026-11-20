import { lazy, Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { FloorPlan } from "@/components/floor/floor-plan";
import type {
  BoxPatch,
  FloorElement,
  FloorLevel,
  FloorTable,
  TableLook,
} from "@/components/floor/types";
import type { FloorTheme } from "@/lib/floor/theme";

// three.js pesa: solo se descarga al abrir la vista 3D
const Floor3D = lazy(() => import("@/components/floor3d/floor-3d"));

export type FloorMode = "2d" | "3d";
export const ALL_FLOORS = "all";

export interface FloorViewProps {
  floors: FloorLevel[];
  tables: FloorTable[];
  elements: FloorElement[];
  /** Id del piso visible o `ALL_FLOORS` para la vista completa */
  floor: string;
  mode: FloorMode;
  label: string;
  look?: (table: FloorTable, theme: FloorTheme) => TableLook;
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onChange?: (id: string, patch: BoxPatch) => void;
}

export function FloorView({ floors, tables, elements, floor, mode, ...rest }: FloorViewProps) {
  const first = floors[0]?.id ?? "";
  const shown = floor === ALL_FLOORS ? floors : floors.filter((f) => f.id === floor);
  const on = <T extends { floor_id?: string | null }>(items: T[], id: string) =>
    items.filter((i) => (i.floor_id ?? first) === id);

  if (mode === "3d") {
    return (
      <Suspense fallback={<Skeleton className="h-[30rem] w-full rounded-lg" />}>
        <Floor3D
          {...rest}
          floors={shown}
          tables={tables}
          elements={elements}
          firstFloorId={first}
        />
      </Suspense>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {shown.map((level) => (
        <section key={level.id} className="flex flex-col gap-2">
          {shown.length > 1 && <h2 className="font-bold text-ink">{level.name}</h2>}
          <FloorPlan
            {...rest}
            label={`${rest.label} · ${level.name}`}
            tables={on(tables, level.id)}
            elements={on(elements, level.id)}
          />
        </section>
      ))}
    </div>
  );
}
