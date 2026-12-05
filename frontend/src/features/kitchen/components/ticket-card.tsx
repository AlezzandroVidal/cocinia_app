import { BellRing, Clock, Soup } from "lucide-react";

import { OrderNote } from "@/components/orders/order-note";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { minutesSince, waitLevel } from "@/features/kitchen/lib/wait-time";
import type { StaffRole } from "@/lib/auth/roles";
import { nextStep } from "@/lib/resources/order-flow";
import type { Order, OrderStatus } from "@/lib/resources/orders";
import { cn } from "@/lib/utils";

const LEVEL_STYLE = {
  normal: "bg-muted text-muted-foreground",
  warning: "bg-primary-50 text-primary-600",
  urgent: "bg-danger text-white",
};

interface TicketCardProps {
  order: Order;
  now: number;
  role: StaffRole | undefined;
  onAdvance: (status: OrderStatus) => void;
  busy: boolean;
}

export function TicketCard({ order, now, role, onAdvance, busy }: TicketCardProps) {
  const minutes = minutesSince(order.created_at, now);
  const next = nextStep(order.status, role);
  const ready = order.status === "ready";
  return (
    <Card
      className={cn("flex flex-col gap-2 p-3", ready && "border-success ring-1 ring-success")}
      data-testid="ticket"
    >
      <div className="flex items-center justify-between">
        <span className="text-base font-extrabold text-ink">Mesa {order.table_number}</span>
        <span
          className={cn(
            "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold",
            LEVEL_STYLE[waitLevel(minutes)],
          )}
        >
          <Clock className="size-3" />
          {minutes} min
        </span>
      </div>
      <ul className="flex flex-col gap-1.5">
        {order.items.map((line) => (
          <li key={line.id} className="flex items-center gap-2">
            <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm bg-primary-50 text-primary-600">
              {line.image_url ? (
                <img
                  src={line.image_url}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              ) : (
                <Soup className="size-4" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-sm leading-tight">
              <span className="font-bold text-ink">{line.quantity} ×</span> {line.name}
              {line.notes && (
                <div className="text-xs font-medium text-primary-600">{line.notes}</div>
              )}
            </div>
          </li>
        ))}
      </ul>
      <OrderNote note={order.notes} className="px-2 py-1.5 text-xs" />
      {next ? (
        <Button size="sm" disabled={busy} onClick={() => onAdvance(next.status)}>
          {next.label}
        </Button>
      ) : (
        ready && (
          <p className="flex items-center gap-1.5 rounded-sm bg-muted px-2 py-1.5 text-xs font-semibold text-ink">
            <BellRing className="size-3.5 text-success" />
            Esperando al mozo · listo hace {minutesSince(
              order.updated_at ?? order.created_at,
              now,
            )}{" "}
            min
          </p>
        )
      )}
    </Card>
  );
}
