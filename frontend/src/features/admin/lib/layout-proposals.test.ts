import { describe, expect, it } from "vitest";

import { applyProposals, proposalSummary } from "@/features/admin/lib/layout-proposals";
import type { FloorTable } from "@/components/floor/types";

const table = (number: number): FloorTable =>
  ({
    id: `t${number}`,
    number,
    seats: 4,
    qr_token: "qr",
    is_active: true,
    pos_x: 0,
    pos_y: 0,
    width: 80,
    height: 80,
    shape: "square",
  }) as FloorTable;

const at = (pos_x: number) => ({
  pos_x,
  pos_y: 10,
  width: 90,
  height: 90,
  shape: "round" as const,
});

describe("applyProposals", () => {
  it("asigna las propuestas a las mesas por número", () => {
    const result = applyProposals([table(2), table(1)], [at(100), at(300)]);
    expect(result.tables.find((t) => t.number === 1)).toMatchObject({ pos_x: 100, shape: "round" });
    expect(result.tables.find((t) => t.number === 2)?.pos_x).toBe(300);
    expect(proposalSummary(result)).toBe("Revisa las posiciones y guarda el plano.");
  });

  it("deja en su sitio las mesas que no aparecen", () => {
    const result = applyProposals([table(1), table(2), table(3)], [at(100)]);
    expect(result.tables.map((t) => t.pos_x)).toEqual([100, 0, 0]);
    expect(proposalSummary(result)).toMatch(/2 de 3 mesas/);
  });

  it("devuelve las mesas que sobran en la foto para crearlas", () => {
    const result = applyProposals([table(1)], [at(100), at(300), at(500)]);
    expect(result.extra.map((p) => p.pos_x)).toEqual([300, 500]);
    expect(proposalSummary(result)).toMatch(/2 mesas nuevas/);
  });
});
