import type Konva from "konva";
import { Circle, Group, Rect, Text } from "react-konva";

import { boxProps, hoverCursor } from "@/components/floor/box-handlers";
import type { BoxPatch, FloorTable, TableLook } from "@/components/floor/types";
import { CHAIR_RADIUS, chairPositions } from "@/lib/floor/geometry";
import type { FloorTheme } from "@/lib/floor/theme";

interface TableNodeProps {
  table: FloorTable;
  look: TableLook;
  theme: FloorTheme;
  editable: boolean;
  selected: boolean;
  register: (id: string, node: Konva.Group | null) => void;
  onSelect: () => void;
  onChange: (patch: BoxPatch) => void;
}

export function TableNode({
  table,
  look,
  theme,
  editable,
  selected,
  register,
  onSelect,
  onChange,
}: TableNodeProps) {
  const { width, height } = table;
  const round = table.shape === "round";

  return (
    <Group
      ref={(node) => register(table.id, node)}
      {...boxProps(table, { minSize: 40, keepSquare: round, onChange })}
      draggable={editable}
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onSelect}
      {...hoverCursor(editable ? "move" : "pointer")}
    >
      {chairPositions(table).map((chair, index) => (
        <Circle
          key={index}
          x={chair.x}
          y={chair.y}
          radius={CHAIR_RADIUS}
          fill={theme.cream}
          stroke={theme.line}
          strokeWidth={2}
        />
      ))}
      {round ? (
        <Circle
          x={width / 2}
          y={height / 2}
          radius={width / 2}
          fill={look.fill}
          stroke={selected ? theme.primary : look.stroke}
          strokeWidth={selected ? 4 : 2}
        />
      ) : (
        <Rect
          width={width}
          height={height}
          cornerRadius={14}
          fill={look.fill}
          stroke={selected ? theme.primary : look.stroke}
          strokeWidth={selected ? 4 : 2}
        />
      )}
      <Text
        text={String(table.number)}
        x={width / 2}
        y={height / 2}
        offsetX={width / 2}
        offsetY={height / 2}
        width={width}
        height={height}
        rotation={-(table.rotation ?? 0)}
        align="center"
        verticalAlign="middle"
        fontSize={Math.min(width, height) * 0.36}
        fontStyle="800"
        fontFamily={theme.font}
        fill={look.text}
        listening={false}
      />
    </Group>
  );
}
