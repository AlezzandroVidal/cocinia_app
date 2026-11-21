import { CALL_KIND } from "@/lib/resources/call-kinds";
import { STATUS_LABEL } from "@/lib/resources/order-flow";
import type { SessionTimeline } from "@/lib/resources/sessions";
import { formatPrice } from "@/lib/utils";

export interface VisitEvent {
  id: string;
  at: string;
  title: string;
  detail?: string;
  orderId?: string;
}

export const dishCount = (n: number) => `${n} ${n === 1 ? "plato" : "platos"}`;

export function visitEvents(visit: SessionTimeline): VisitEvent[] {
  const events: VisitEvent[] = [
    {
      id: "opened",
      at: visit.opened_at,
      title: "Mesa abierta",
      detail: visit.opened_by_staff ? "Por el personal" : "Al escanear el QR",
    },
    ...visit.orders.map((order) => ({
      id: order.id,
      at: order.created_at,
      title: `Pedido · ${formatPrice(order.total)}`,
      detail: `${STATUS_LABEL[order.status]} · ${dishCount(order.items.length)}`,
      orderId: order.id,
    })),
    ...visit.calls.map((call) => ({
      id: call.id,
      at: call.created_at,
      title: CALL_KIND[call.kind].label,
      detail: call.resolved_at ? "Atendido" : "Pendiente",
    })),
  ];
  if (visit.closed_at) events.push({ id: "closed", at: visit.closed_at, title: "Mesa cerrada" });
  return events.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}
