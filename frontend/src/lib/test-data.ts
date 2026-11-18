import type { Order } from "@/lib/resources/orders";

export function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "o1",
    table_id: "t4",
    table_number: 4,
    session_id: "s1",
    status: "pending",
    notes: null,
    created_at: "2026-11-18T20:00:00Z",
    items: [
      {
        id: "l1",
        menu_item_id: "m1",
        name: "Lomo saltado",
        quantity: 2,
        unit_price: 42,
        notes: null,
      },
    ],
    total: 84,
    ...overrides,
  };
}
