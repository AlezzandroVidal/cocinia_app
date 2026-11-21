import type { WaiterCall } from "@/lib/resources/calls";
import type { TableSession } from "@/lib/resources/sessions";

import { tableStatus } from "./table-status";

const session = { id: "s1", table_id: "t1", opened_at: "", closed_at: null } as TableSession;
const call = (kind: WaiterCall["kind"]) => ({ id: kind, table_id: "t1", kind }) as WaiterCall;

describe("tableStatus", () => {
  it("sin sesión la mesa está libre", () => {
    expect(tableStatus("t1", [], []).state).toBe("free");
  });

  it("con sesión y sin llamados está ocupada", () => {
    expect(tableStatus("t1", [session], []).state).toBe("occupied");
  });

  it("pedir la cuenta tiene prioridad sobre llamar al mozo", () => {
    expect(tableStatus("t1", [session], [call("waiter"), call("bill")]).state).toBe("bill");
  });

  it("un escaneo en mesa ocupada pide revisarla, sin taparle un llamado al mozo", () => {
    expect(tableStatus("t1", [session], [call("scan")]).state).toBe("check");
    expect(tableStatus("t1", [session], [call("scan"), call("waiter")]).state).toBe("waiter");
  });

  it("ignora llamados de otras mesas", () => {
    const other = { ...call("waiter"), table_id: "t2" };
    expect(tableStatus("t1", [session], [other]).state).toBe("occupied");
  });
});
