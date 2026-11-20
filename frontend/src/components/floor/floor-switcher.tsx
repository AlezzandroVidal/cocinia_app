import { Box, Layers, Map as MapIcon } from "lucide-react";
import type { ReactNode } from "react";

import { ALL_FLOORS, type FloorMode } from "@/components/floor/floor-view";
import type { FloorLevel } from "@/components/floor/types";
import { cn } from "@/lib/utils";

interface FloorSwitcherProps {
  floors: FloorLevel[];
  floor: string;
  mode: FloorMode;
  onFloor: (id: string) => void;
  onMode: (mode: FloorMode) => void;
  /** Acciones extra del editor (agregar o renombrar pisos) */
  children?: ReactNode;
}

const TRACK =
  "scrollbar-none flex max-w-full gap-1 overflow-x-auto rounded-full border bg-muted p-1";
const PILL =
  "flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-ink";
const ACTIVE = "bg-background text-primary-600 shadow-card hover:text-primary-600";

function Pill(props: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={props.active}
      onClick={props.onClick}
      className={cn(PILL, props.active && ACTIVE)}
    >
      {props.children}
    </button>
  );
}

export function FloorSwitcher({
  floors,
  floor,
  mode,
  onFloor,
  onMode,
  children,
}: FloorSwitcherProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="Piso" className={TRACK}>
        {floors.length > 1 && (
          <Pill active={floor === ALL_FLOORS} onClick={() => onFloor(ALL_FLOORS)}>
            <Layers className="size-4" />
            Todos
          </Pill>
        )}
        {floors.map((f) => (
          <Pill key={f.id} active={floor === f.id} onClick={() => onFloor(f.id)}>
            {f.name}
          </Pill>
        ))}
      </div>
      {children}
      <div role="group" aria-label="Vista" className={cn(TRACK, "ml-auto")}>
        <Pill active={mode === "2d"} onClick={() => onMode("2d")}>
          <MapIcon className="size-4" />
          2D
        </Pill>
        <Pill active={mode === "3d"} onClick={() => onMode("3d")}>
          <Box className="size-4" />
          3D
        </Pill>
      </div>
    </div>
  );
}
