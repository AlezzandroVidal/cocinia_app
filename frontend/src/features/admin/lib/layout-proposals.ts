import type { FloorTable } from "@/components/floor/types";
import type { Schemas } from "@/lib/api";

export type ProposedTable = Schemas["ProposedTable"];

export interface AppliedLayout<T extends FloorTable> {
  tables: T[];
  /** Mesas de la foto que sobran: el editor las crea como mesas nuevas */
  extra: ProposedTable[];
  unplaced: number;
}

// La propuesta n-ésima (en orden de lectura) va a la mesa n-ésima por número
export function applyProposals<T extends FloorTable>(
  tables: T[],
  proposals: ProposedTable[],
): AppliedLayout<T> {
  const ordered = [...tables].sort((a, b) => a.number - b.number);
  const placed = new Map(ordered.map((table, i) => [table.id, proposals[i]]));
  return {
    tables: tables.map((table) => {
      const proposal = placed.get(table.id);
      return proposal ? { ...table, ...proposal } : table;
    }),
    extra: proposals.slice(tables.length),
    unplaced: Math.max(tables.length - proposals.length, 0),
  };
}

export function proposalSummary({ tables, extra, unplaced }: AppliedLayout<FloorTable>): string {
  if (extra.length > 0)
    return `Se agregaron ${extra.length} mesas nuevas que aparecen en la foto. Revisa y guarda.`;
  if (unplaced > 0)
    return `${unplaced} de ${tables.length} mesas no aparecen en la foto y quedan donde estaban.`;
  return "Revisa las posiciones y guarda el plano.";
}
