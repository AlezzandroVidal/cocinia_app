import type Konva from "konva";
import { Circle, Group, Rect, Text } from "react-konva";

import type { FloorTable, TableLook, TablePatch } from "@/components/floor/types";
import { CHAIR_RADIUS, chairPositions, clampToPlan } from "@/lib/floor/geometry";
import type { FloorTheme } from "@/lib/floor/theme";

interface TableNodeProps {
  table: FloorTable;
  look: TableLook;
  theme: FloorTheme;
  editable: boolean;
  selected: boolean;
  register: (id: string, node: Konva.Group | null) => void;
  onSelect: () => void;
  onChange: (patch: TablePatch) => void;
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

  const finishTransform = (event: Konva.KonvaEventObject<Event>) => {
    const node = event.target;
    let nextWidth = Math.max(40, Math.round(width * node.scaleX()));
    let nextHeight = Math.max(40, Math.round(height * node.scaleY()));
    if (round) nextWidth = nextHeight = Math.max(nextWidth, nextHeight);
    node.scale({ x: 1, y: 1 });
    const position = clampToPlan(node.x(), node.y(), nextWidth, nextHeight);
    onChange({ width: nextWidth, height: nextHeight, pos_x: position.x, pos_y: position.y });
  };

  return (
    <Group
      ref={(node) => register(table.id, node)}
      x={table.pos_x}
      y={table.pos_y}
      draggable={editable}
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onSelect}
      onDragEnd={(event) => {
        const position = clampToPlan(event.target.x(), event.target.y(), width, height);
        event.target.position(position);
        onChange({ pos_x: position.x, pos_y: position.y });
      }}
      onTransformEnd={finishTransform}
      onMouseEnter={(event) => {
        const stage = event.target.getStage();
        if (stage) stage.container().style.cursor = editable ? "move" : "pointer";
      }}
      onMouseLeave={(event) => {
        const stage = event.target.getStage();
        if (stage) stage.container().style.cursor = "default";
      }}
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
        width={width}
        height={height}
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
