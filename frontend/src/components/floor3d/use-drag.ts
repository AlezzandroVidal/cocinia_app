import type { ThreeEvent } from "@react-three/fiber";
import { useThree } from "@react-three/fiber";
import { useRef } from "react";

import type { BoxPatch } from "@/components/floor/types";
import { dropPoint } from "@/components/floor3d/space";

interface DragBox {
  width: number;
  height: number;
}

/** Arrastre sobre el piso: mientras dura, la cámara deja de girar. */
export function useDrag(
  box: DragBox,
  floorY: number,
  enabled: boolean,
  onChange: (patch: BoxPatch) => void,
) {
  const get = useThree((state) => state.get);
  const dragging = useRef(false);
  if (!enabled) return {};

  const orbit = (enabled: boolean) => {
    const controls = get().controls as { enabled: boolean } | null;
    if (controls) controls.enabled = enabled;
  };

  const stop = (event: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return;
    dragging.current = false;
    (event.target as Element).releasePointerCapture(event.pointerId);
    orbit(true);
  };

  return {
    onPointerDown: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      dragging.current = true;
      (event.target as Element).setPointerCapture(event.pointerId);
      orbit(false);
    },
    onPointerMove: (event: ThreeEvent<PointerEvent>) => {
      if (!dragging.current) return;
      const point = dropPoint(event.ray, floorY, box.width, box.height);
      if (point) onChange({ pos_x: point.x, pos_y: point.y });
    },
    onPointerUp: stop,
    onPointerCancel: stop,
  };
}
