import type Konva from "konva";
import { Circle, Group, Rect, Text } from "react-konva";

import { boxProps, hoverCursor } from "@/components/floor/box-handlers";
import type { BoxPatch, FloorElement } from "@/components/floor/types";
import { ELEMENTS } from "@/lib/floor/elements";
import type { FloorTheme } from "@/lib/floor/theme";

interface ElementNodeProps {
  element: FloorElement;
  theme: FloorTheme;
  editable: boolean;
  selected: boolean;
  register: (id: string, node: Konva.Group | null) => void;
  onSelect: () => void;
  onChange: (patch: BoxPatch) => void;
}

const THIN = 24;

export function ElementNode(props: ElementNodeProps) {
  const { element, theme, editable, selected, register, onSelect, onChange } = props;
  const { width, height, kind } = element;
  const stroke = selected ? theme.primary : theme.line;
  const fill = ELEMENTS[kind].fill(theme);
  const thin = Math.min(width, height) < THIN;

  return (
    <Group
      ref={(node) => register(element.id, node)}
      {...boxProps(element, { minSize: 10, keepSquare: kind === "plant", onChange })}
      draggable={editable}
      listening={editable}
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onSelect}
      {...hoverCursor("move")}
    >
      {kind === "plant" ? (
        <Circle
          x={width / 2}
          y={height / 2}
          radius={width / 2}
          fill={fill}
          opacity={0.55}
          stroke={stroke}
          strokeWidth={selected ? 3 : 1}
        />
      ) : (
        <Rect
          width={width}
          height={height}
          cornerRadius={thin ? 2 : 10}
          fill={fill}
          stroke={stroke}
          strokeWidth={selected ? 3 : kind === "zone" ? 2 : 1}
          dash={kind === "zone" || kind === "window" ? [10, 6] : undefined}
        />
      )}
      {element.label && !thin && (
        <Text
          text={element.label}
          width={width}
          height={height}
          padding={8}
          align="center"
          verticalAlign={kind === "zone" ? "top" : "middle"}
          fontSize={14}
          fontStyle="700"
          fontFamily={theme.font}
          fill={theme.mutedForeground}
          listening={false}
        />
      )}
    </Group>
  );
}
