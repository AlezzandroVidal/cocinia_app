import type Konva from "konva";
import { useEffect, useRef } from "react";
import { Layer, Line, Stage, Transformer } from "react-konva";

import { ElementNode } from "@/components/floor/element-node";
import { TableNode } from "@/components/floor/table-node";
import type { BoxPatch, FloorElement, FloorTable, TableLook } from "@/components/floor/types";
import { PLAN_HEIGHT, PLAN_WIDTH } from "@/lib/floor/geometry";
import { useFloorTheme, type FloorTheme } from "@/lib/floor/theme";
import { useElementWidth } from "@/lib/use-element-width";

const GRID_STEP = 50;

interface FloorPlanProps {
  tables: FloorTable[];
  elements?: FloorElement[];
  label: string;
  look?: (table: FloorTable, theme: FloorTheme) => TableLook;
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onChange?: (id: string, patch: BoxPatch) => void;
}

const defaultLook = (_: FloorTable, theme: FloorTheme): TableLook => ({
  fill: theme.card,
  stroke: theme.line,
  text: theme.ink,
});

function GridLines({ theme }: { theme: FloorTheme }) {
  const vertical = Array.from(
    { length: PLAN_WIDTH / GRID_STEP - 1 },
    (_, i) => (i + 1) * GRID_STEP,
  );
  const horizontal = Array.from(
    { length: PLAN_HEIGHT / GRID_STEP - 1 },
    (_, i) => (i + 1) * GRID_STEP,
  );
  return (
    <>
      {vertical.map((x) => (
        <Line
          key={`v${x}`}
          points={[x, 0, x, PLAN_HEIGHT]}
          stroke={theme.line}
          strokeWidth={1}
          listening={false}
        />
      ))}
      {horizontal.map((y) => (
        <Line
          key={`h${y}`}
          points={[0, y, PLAN_WIDTH, y]}
          stroke={theme.line}
          strokeWidth={1}
          listening={false}
        />
      ))}
    </>
  );
}

export function FloorPlan({
  tables,
  elements = [],
  label,
  look = defaultLook,
  editable = false,
  selectedId,
  onSelect,
  onChange,
}: FloorPlanProps) {
  const box = useRef<HTMLDivElement>(null);
  const width = useElementWidth(box);
  const theme = useFloorTheme();
  const transformer = useRef<Konva.Transformer>(null);
  const nodes = useRef(new Map<string, Konva.Group>());
  const scale = width / PLAN_WIDTH;
  const keepRatio =
    tables.find((t) => t.id === selectedId)?.shape === "round" ||
    elements.find((e) => e.id === selectedId)?.kind === "plant";
  const register = (id: string, node: Konva.Group | null) =>
    node ? nodes.current.set(id, node) : nodes.current.delete(id);

  useEffect(() => {
    const node = selectedId ? nodes.current.get(selectedId) : undefined;
    transformer.current?.nodes(editable && node ? [node] : []);
  }, [selectedId, tables, elements, editable]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      className="w-full overflow-hidden rounded-lg border bg-canvas"
    >
      {width > 0 && (
        <Stage
          width={width}
          height={PLAN_HEIGHT * scale}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={(event) => event.target === event.target.getStage() && onSelect?.(null)}
          onTouchStart={(event) => event.target === event.target.getStage() && onSelect?.(null)}
        >
          <Layer>
            {editable && <GridLines theme={theme} />}
            {elements.map((element) => (
              <ElementNode
                key={element.id}
                element={element}
                theme={theme}
                editable={editable}
                selected={element.id === selectedId}
                register={register}
                onSelect={() => onSelect?.(element.id)}
                onChange={(patch) => onChange?.(element.id, patch)}
              />
            ))}
            {tables.map((table) => (
              <TableNode
                key={table.id}
                table={table}
                look={look(table, theme)}
                theme={theme}
                editable={editable}
                selected={table.id === selectedId}
                register={register}
                onSelect={() => onSelect?.(table.id)}
                onChange={(patch) => onChange?.(table.id, patch)}
              />
            ))}
            {editable && (
              <Transformer
                ref={transformer}
                rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
                keepRatio={keepRatio}
                enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]}
                anchorStroke={theme.primary}
                borderStroke={theme.primary}
                boundBoxFunc={(old, next) =>
                  next.width < 10 * scale || next.height < 10 * scale ? old : next
                }
              />
            )}
          </Layer>
        </Stage>
      )}
    </div>
  );
}
