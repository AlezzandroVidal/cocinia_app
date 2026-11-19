import { makeOrder } from "@/lib/test-data";

import { longWaits } from "./long-waits";

const now = Date.parse("2026-11-18T20:30:00Z");

describe("longWaits", () => {
  it("avisa de pedidos en cocina que esperan demasiado, el más antiguo primero", () => {
    const orders = [
      makeOrder({ id: "a", table_number: 2, created_at: "2026-11-18T20:20:00Z" }),
      makeOrder({
        id: "b",
        table_number: 4,
        created_at: "2026-11-18T20:05:00Z",
        status: "preparing",
      }),
      makeOrder({ id: "c", table_number: 5, created_at: "2026-11-18T20:10:00Z" }),
      makeOrder({ id: "d", table_number: 6, created_at: "2026-11-18T19:00:00Z", status: "ready" }),
    ];
    expect(longWaits(orders, now)).toEqual([
      { table: 4, minutes: 25 },
      { table: 5, minutes: 20 },
    ]);
  });
});
