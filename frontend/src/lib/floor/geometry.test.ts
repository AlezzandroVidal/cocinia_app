import { chairPositions, clampToPlan, PLAN_WIDTH } from "./geometry";

describe("chairPositions", () => {
  it("una mesa cuadrada de 4 tiene una silla por lado, fuera de la mesa", () => {
    const chairs = chairPositions({ width: 80, height: 80, seats: 4, shape: "square" });
    expect(chairs).toHaveLength(4);
    expect(chairs).toContainEqual({ x: 40, y: -14 });
    expect(chairs).toContainEqual({ x: 40, y: 94 });
    expect(chairs).toContainEqual({ x: 94, y: 40 });
    expect(chairs).toContainEqual({ x: -14, y: 40 });
  });

  it("dos sillas quedan enfrentadas arriba y abajo", () => {
    const chairs = chairPositions({ width: 80, height: 80, seats: 2, shape: "square" });
    expect(chairs.map((c) => c.y)).toEqual([-14, 94]);
  });

  it("en una mesa redonda las sillas rodean el centro a la misma distancia", () => {
    const chairs = chairPositions({ width: 100, height: 100, seats: 6, shape: "round" });
    const distances = chairs.map((c) => Math.round(Math.hypot(c.x - 50, c.y - 50)));
    expect(new Set(distances)).toEqual(new Set([64]));
  });
});

describe("clampToPlan", () => {
  it("ajusta a la cuadrícula y no deja salir la mesa del plano", () => {
    expect(clampToPlan(123, -20, 80, 80)).toEqual({ x: 120, y: 0 });
    expect(clampToPlan(PLAN_WIDTH, 50, 80, 80).x).toBe(PLAN_WIDTH - 80);
  });
});
