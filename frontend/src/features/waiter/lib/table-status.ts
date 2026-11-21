import type { WaiterCall } from "@/lib/resources/calls";
import type { TableSession } from "@/lib/resources/sessions";

export type TableState = "free" | "occupied" | "check" | "waiter" | "bill";

export interface TableStatus {
  state: TableState;
  session?: TableSession;
  calls: WaiterCall[];
}

export const TABLE_STATE_LABEL: Record<TableState, string> = {
  free: "Libre",
  occupied: "Ocupada",
  check: "Revisar: nuevo escaneo",
  waiter: "Llama al mozo",
  bill: "Pide la cuenta",
};

export function tableStatus(
  tableId: string,
  sessions: TableSession[],
  calls: WaiterCall[],
): TableStatus {
  const session = sessions.find((s) => s.table_id === tableId);
  const tableCalls = calls.filter((c) => c.table_id === tableId);
  if (!session) return { state: "free", calls: tableCalls };
  if (tableCalls.some((c) => c.kind === "bill"))
    return { state: "bill", session, calls: tableCalls };
  if (tableCalls.some((c) => c.kind === "waiter"))
    return { state: "waiter", session, calls: tableCalls };
  if (tableCalls.length) return { state: "check", session, calls: tableCalls };
  return { state: "occupied", session, calls: tableCalls };
}
