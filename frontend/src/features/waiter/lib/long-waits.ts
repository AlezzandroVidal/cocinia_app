import type { Order } from "@/lib/resources/orders";

export const WAIT_ALERT_MINUTES = 15;

export interface LongWait {
  table: number | null | undefined;
  minutes: number;
}

export function longWaits(orders: Order[], now: number, limit = WAIT_ALERT_MINUTES): LongWait[] {
  return orders
    .filter((o) => o.status === "pending" || o.status === "preparing")
    .map((o) => ({
      table: o.table_number,
      minutes: Math.floor((now - Date.parse(o.created_at)) / 60_000),
    }))
    .filter((w) => w.minutes >= limit)
    .sort((a, b) => b.minutes - a.minutes);
}
