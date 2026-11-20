import { Plane, Vector3, type Ray } from "three";

import { PLAN_HEIGHT, PLAN_WIDTH, clampToPlan } from "@/lib/floor/geometry";

// 100 unidades del plano = 1 m en la escena
export const UNIT = 0.01;
export const FLOOR_GAP = 3.4;
const deg = Math.PI / 180;

interface Box {
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
  rotation?: number;
}

/** Centro del objeto en la escena y su giro alrededor del eje vertical. */
export function placement(box: Box, floorY: number) {
  return {
    position: [
      (box.pos_x + box.width / 2 - PLAN_WIDTH / 2) * UNIT,
      floorY,
      (box.pos_y + box.height / 2 - PLAN_HEIGHT / 2) * UNIT,
    ] as [number, number, number],
    // El plano gira en sentido horario visto desde arriba; en three.js eso es negativo
    rotation: [0, -(box.rotation ?? 0) * deg, 0] as [number, number, number],
  };
}

/** Punto del piso bajo el puntero, convertido a la esquina superior izquierda del plano. */
export function dropPoint(ray: Ray, floorY: number, width: number, height: number) {
  const hit = ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -floorY), new Vector3());
  if (!hit) return null;
  const x = hit.x / UNIT + PLAN_WIDTH / 2 - width / 2;
  const y = hit.z / UNIT + PLAN_HEIGHT / 2 - height / 2;
  return clampToPlan(x, y, width, height);
}
