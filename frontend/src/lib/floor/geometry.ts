export const PLAN_WIDTH = 1000;
export const PLAN_HEIGHT = 700;
export const GRID = 10;
export const CHAIR_RADIUS = 9;
const CHAIR_GAP = 14;

export interface TableShapeBox {
  width: number;
  height: number;
  seats: number;
  shape: "square" | "round";
}

export interface Point {
  x: number;
  y: number;
}

function spread(count: number, length: number) {
  return Array.from({ length: count }, (_, i) => ((i + 1) * length) / (count + 1));
}

// Orden arriba, abajo, derecha, izquierda: 2 sillas quedan enfrentadas, 6 quedan 2-2-1-1
function sideCounts(seats: number) {
  const base = Math.floor(seats / 4);
  return [0, 2, 1, 3].map((order) => base + (order < seats % 4 ? 1 : 0));
}

export function chairPositions({ width, height, seats, shape }: TableShapeBox): Point[] {
  if (shape === "round") {
    const radius = Math.min(width, height) / 2 + CHAIR_GAP;
    return Array.from({ length: seats }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / seats;
      return { x: width / 2 + radius * Math.cos(angle), y: height / 2 + radius * Math.sin(angle) };
    });
  }
  const [top, right, bottom, left] = sideCounts(seats);
  return [
    ...spread(top, width).map((x) => ({ x, y: -CHAIR_GAP })),
    ...spread(right, height).map((y) => ({ x: width + CHAIR_GAP, y })),
    ...spread(bottom, width).map((x) => ({ x, y: height + CHAIR_GAP })),
    ...spread(left, height).map((y) => ({ x: -CHAIR_GAP, y })),
  ];
}

export function snap(value: number) {
  return Math.round(value / GRID) * GRID;
}

export function clampToPlan(x: number, y: number, width: number, height: number): Point {
  return {
    x: Math.min(Math.max(snap(x), 0), PLAN_WIDTH - width),
    y: Math.min(Math.max(snap(y), 0), PLAN_HEIGHT - height),
  };
}
