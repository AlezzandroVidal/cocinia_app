import type Konva from "konva";

import type { BoxPatch } from "@/components/floor/types";
import { clampToPlan } from "@/lib/floor/geometry";

interface Box {
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
  rotation?: number;
}

interface Options {
  minSize: number;
  keepSquare?: boolean;
  onChange: (patch: BoxPatch) => void;
}

/** El grupo gira sobre su centro; la API guarda la esquina superior izquierda sin girar. */
export function boxProps(box: Box, { minSize, keepSquare, onChange }: Options) {
  const { width, height } = box;
  const topLeft = (node: Konva.Node, w: number, h: number) =>
    clampToPlan(node.x() - w / 2, node.y() - h / 2, w, h);

  return {
    x: box.pos_x + width / 2,
    y: box.pos_y + height / 2,
    offsetX: width / 2,
    offsetY: height / 2,
    rotation: box.rotation ?? 0,
    onDragEnd: (event: Konva.KonvaEventObject<DragEvent>) => {
      const position = topLeft(event.target, width, height);
      event.target.position({ x: position.x + width / 2, y: position.y + height / 2 });
      onChange({ pos_x: position.x, pos_y: position.y });
    },
    onTransformEnd: (event: Konva.KonvaEventObject<Event>) => {
      const node = event.target;
      let w = Math.max(minSize, Math.round(width * node.scaleX()));
      let h = Math.max(minSize, Math.round(height * node.scaleY()));
      if (keepSquare) w = h = Math.max(w, h);
      node.scale({ x: 1, y: 1 });
      const position = topLeft(node, w, h);
      const rotation = Math.round(((node.rotation() % 360) + 360) % 360);
      onChange({ width: w, height: h, pos_x: position.x, pos_y: position.y, rotation });
    },
  };
}

export function hoverCursor(cursor: string) {
  return {
    onMouseEnter: (event: Konva.KonvaEventObject<MouseEvent>) => {
      const stage = event.target.getStage();
      if (stage) stage.container().style.cursor = cursor;
    },
    onMouseLeave: (event: Konva.KonvaEventObject<MouseEvent>) => {
      const stage = event.target.getStage();
      if (stage) stage.container().style.cursor = "default";
    },
  };
}
