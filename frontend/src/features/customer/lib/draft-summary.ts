import type { Order } from "@/lib/resources/orders";

export interface DraftSummary {
  count: number;
  total: number;
}

export function draftSummary(draft: Order | null | undefined): DraftSummary {
  const count = (draft?.items ?? []).reduce((sum, line) => sum + line.quantity, 0);
  return { count, total: draft?.total ?? 0 };
}
