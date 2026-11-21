import type { Order } from "@/lib/resources/orders";

export interface BoardTile {
  key: string;
  tableNumber: number | null;
  orders: number;
  since: string;
  queued: boolean;
}

function group(orders: Order[], sinceOf: (order: Order) => string): BoardTile[] {
  const tiles = new Map<string, BoardTile>();
  for (const order of orders) {
    const since = sinceOf(order);
    const tile = tiles.get(order.table_id);
    if (!tile) {
      tiles.set(order.table_id, {
        key: order.table_id,
        tableNumber: order.table_number,
        orders: 1,
        since,
        queued: order.status === "pending",
      });
      continue;
    }
    tile.orders += 1;
    tile.since = since < tile.since ? since : tile.since;
    tile.queued &&= order.status === "pending";
  }
  return [...tiles.values()].sort((a, b) => a.since.localeCompare(b.since));
}

// Una ficha por mesa: varios pedidos de la misma mesa no se repiten en pantalla
export function boardTiles(orders: Order[]) {
  return {
    preparing: group(
      orders.filter((o) => o.status === "pending" || o.status === "preparing"),
      (o) => o.created_at,
    ),
    ready: group(
      orders.filter((o) => o.status === "ready"),
      (o) => o.updated_at ?? o.created_at,
    ),
  };
}
