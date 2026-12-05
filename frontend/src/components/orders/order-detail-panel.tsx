import { Soup } from "lucide-react";
import type { ReactNode } from "react";

import { SidePanel } from "@/components/feedback/side-panel";
import { OrderNote } from "@/components/orders/order-note";
import { Badge } from "@/components/ui/badge";
import { localTime } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/resources/order-flow";
import type { Order } from "@/lib/resources/orders";
import { formatPrice } from "@/lib/utils";

import { LONG_DATE, SOURCE_LABEL } from "./order-labels";
import { dishCount } from "./visit-events";
import { VisitTimeline } from "./visit-timeline";

interface OrderDetailPanelProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-md bg-muted p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold text-ink">{children}</dd>
    </div>
  );
}

export function OrderDetailPanel({ order, open, onOpenChange }: OrderDetailPanelProps) {
  return (
    <SidePanel
      wide
      open={open}
      onOpenChange={onOpenChange}
      title={order ? `Pedido · Mesa ${order.table_number ?? "?"}` : "Pedido"}
      description={order ? `N.º ${order.id.slice(0, 8).toUpperCase()}` : undefined}
    >
      {order && (
        <div className="flex flex-col gap-6">
          <dl className="grid grid-cols-2 gap-2">
            <Fact label="Fecha">
              <span className="capitalize">{LONG_DATE.format(new Date(order.created_at))}</span>
            </Fact>
            <Fact label="Hora">{localTime(order.created_at)}</Fact>
            <Fact label="Mesa">{order.table_number ?? "—"}</Fact>
            <Fact label="Origen">{order.source ? SOURCE_LABEL[order.source] : "—"}</Fact>
            <Fact label="Estado">
              <Badge variant={order.status === "cancelled" ? "outline" : "secondary"}>
                {STATUS_LABEL[order.status]}
              </Badge>
            </Fact>
            <Fact label="Total">{formatPrice(order.total)}</Fact>
          </dl>

          <section className="flex flex-col gap-3">
            <h3 className="font-bold text-ink">{dishCount(order.items.length)}</h3>
            <ul className="flex flex-col gap-2">
              {order.items.map((line) => (
                <li key={line.id} className="flex items-center gap-3 text-sm">
                  <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md bg-primary-50 text-primary-600">
                    {line.image_url ? (
                      <img src={line.image_url} alt="" className="size-full object-cover" />
                    ) : (
                      <Soup className="size-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-ink">
                      {line.quantity} × {line.name}
                    </div>
                    <div className="text-muted-foreground">
                      {formatPrice(line.unit_price)} c/u
                      {line.notes && <span className="text-primary-600"> · {line.notes}</span>}
                    </div>
                  </div>
                  <span className="font-semibold tabular-nums">
                    {formatPrice(line.unit_price * line.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <OrderNote note={order.notes} />
            <div className="flex justify-between border-t pt-3 text-lg font-extrabold text-ink">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(order.total)}</span>
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="font-bold text-ink">Visita de la mesa</h3>
            {order.session_id ? (
              <VisitTimeline sessionId={order.session_id} currentOrderId={order.id} />
            ) : (
              <p className="text-sm text-muted-foreground">Sin datos de la visita.</p>
            )}
          </section>
        </div>
      )}
    </SidePanel>
  );
}
