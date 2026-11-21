import { Clock, Soup } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { minutesSince, waitLevel } from "@/features/kitchen/lib/wait-time";
import type { Order, OrderStatus } from "@/lib/resources/orders";
import { cn } from "@/lib/utils";

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  pending: { status: "preparing", label: "Empezar" },
  preparing: { status: "ready", label: "Listo" },
};

const LEVEL_STYLE = {
  normal: "bg-muted text-muted-foreground",
  warning: "bg-primary-50 text-primary-600",
  urgent: "bg-danger text-white",
};

interface TicketCardProps {
  order: Order;
  now: number;
  onAdvance: (status: OrderStatus) => void;
  busy: boolean;
}

export function TicketCard({ order, now, onAdvance, busy }: TicketCardProps) {
  const minutes = minutesSince(order.created_at, now);
  const next = NEXT[order.status];
  return (
    <Card className="flex flex-col gap-3 p-4" data-testid="ticket">
      <div className="flex items-center justify-between">
        <span className="text-xl font-extrabold text-ink">Mesa {order.table_number}</span>
        <span
          className={cn(
            "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
            LEVEL_STYLE[waitLevel(minutes)],
          )}
        >
          <Clock className="size-3.5" />
          {minutes} min
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {order.items.map((line) => (
          <li key={line.id} className="flex items-center gap-3">
            <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-md bg-primary-50 text-primary-600">
              {line.image_url ? (
                <img
                  src={line.image_url}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              ) : (
                <Soup className="size-5" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-base">
              <span className="font-bold text-ink">{line.quantity} ×</span> {line.name}
              {line.notes && (
                <div className="text-sm font-medium text-primary-600">{line.notes}</div>
              )}
            </div>
          </li>
        ))}
      </ul>
      {next && (
        <Button size="lg" disabled={busy} onClick={() => onAdvance(next.status)}>
          {next.label}
        </Button>
      )}
    </Card>
  );
}
