import type { Schemas } from "@/lib/api";
import type { Table } from "@/lib/resources/tables";

export type ProposedTable = Schemas["ProposedTable"];

export interface AppliedLayout {
  tables: Table[];
  extra: number;
  unplaced: number;
}

// La propuesta n-ésima (en orden de lectura) va a la mesa n-ésima por número
export function applyProposals(tables: Table[], proposals: ProposedTable[]): AppliedLayout {
  const ordered = [...tables].sort((a, b) => a.number - b.number);
  const placed = new Map(ordered.map((table, i) => [table.id, proposals[i]]));
  return {
    tables: tables.map((table) => {
      const proposal = placed.get(table.id);
      return proposal ? { ...table, ...proposal } : table;
    }),
    extra: Math.max(proposals.length - tables.length, 0),
    unplaced: Math.max(tables.length - proposals.length, 0),
  };
}

export function proposalSummary({ tables, extra, unplaced }: AppliedLayout): string {
  if (extra > 0)
    return `La foto muestra ${extra} mesas más de las que tienes: créalas y vuelve a intentarlo.`;
  if (unplaced > 0)
    return `${unplaced} de ${tables.length} mesas no aparecen en la foto y quedan donde estaban.`;
  return "Revisa las posiciones y guarda el plano.";
}
