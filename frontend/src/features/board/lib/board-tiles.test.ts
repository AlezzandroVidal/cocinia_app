import { makeOrder } from "@/lib/test-data";

import { boardTiles } from "./board-tiles";

describe("boardTiles", () => {
  it("agrupa por mesa, ordena por antigüedad y separa lo listo", () => {
    const tiles = boardTiles([
      makeOrder({ id: "a", table_id: "t4", status: "pending", created_at: "2026-11-21T20:10:00Z" }),
      makeOrder({
        id: "b",
        table_id: "t4",
        status: "preparing",
        created_at: "2026-11-21T20:05:00Z",
      }),
      makeOrder({
        id: "c",
        table_id: "t2",
        table_number: 2,
        status: "pending",
        created_at: "2026-11-21T20:00:00Z",
      }),
      makeOrder({ id: "d", table_id: "t7", table_number: 7, status: "ready" }),
    ]);
    expect(tiles.preparing.map((t) => [t.tableNumber, t.orders, t.queued])).toEqual([
      [2, 1, true],
      [4, 2, false],
    ]);
    expect(tiles.preparing[1].since).toBe("2026-11-21T20:05:00Z");
    expect(tiles.ready.map((t) => t.tableNumber)).toEqual([7]);
  });
});
