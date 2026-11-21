import type { SessionTimeline } from "@/lib/resources/sessions";

import { visitEvents } from "./visit-events";

const visit = {
  id: "s1",
  table_id: "t1",
  table_number: 4,
  opened_at: "2026-11-21T17:00:00Z",
  closed_at: "2026-11-21T18:00:00Z",
  opened_by_staff: false,
  orders: [
    { id: "o1", created_at: "2026-11-21T17:10:00Z", status: "served", total: 42, items: [{}] },
  ],
  calls: [{ id: "c1", created_at: "2026-11-21T17:05:00Z", kind: "scan", resolved_at: null }],
} as unknown as SessionTimeline;

describe("visitEvents", () => {
  it("ordena apertura, avisos, pedidos y cierre por hora", () => {
    const events = visitEvents(visit);
    expect(events.map((e) => e.id)).toEqual(["opened", "c1", "o1", "closed"]);
    expect(events[0].detail).toBe("Al escanear el QR");
    expect(events[1]).toMatchObject({ title: "QR escaneado en mesa ocupada", detail: "Pendiente" });
    expect(events[2]).toMatchObject({ detail: "Servido · 1 plato", orderId: "o1" });
  });
});
