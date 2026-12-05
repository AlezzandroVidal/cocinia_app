import { CheckCheck, ClipboardList, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { OrderNote } from "@/components/orders/order-note";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { minutesSince } from "@/features/kitchen/lib/wait-time";
import { useFloorRealtime } from "@/features/waiter/hooks/use-floor-realtime";
import { STATUS_LABEL } from "@/lib/resources/order-flow";
import { useChangeOrderStatus, useOrders, type Order } from "@/lib/resources/orders";
import { useNow } from "@/lib/use-now";

const ACTIVE = ["pending", "preparing", "ready"] as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

function OrderRow({ order, now, action }: { order: Order; now: number; action?: React.ReactNode }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
    >
      <Card className="flex flex-wrap items-center gap-4 p-4">
        <div className="flex flex-col">
          <span className="text-lg font-extrabold text-ink">Mesa {order.table_number}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            hace {minutesSince(order.created_at, now)} min
          </span>
        </div>
        <ul className="min-w-40 flex-1 text-sm text-muted-foreground">
          {order.items.map((line) => (
            <li key={line.id}>
              {line.quantity} × {line.name}
              {line.notes && <span className="text-primary-600"> · {line.notes}</span>}
            </li>
          ))}
        </ul>
        <OrderNote note={order.notes} className="basis-full" />
        {action ?? <Badge variant="secondary">{STATUS_LABEL[order.status]}</Badge>}
      </Card>
    </motion.li>
  );
}

export function LiveOrders() {
  useFloorRealtime();
  const now = useNow();
  const orders = useOrders(ACTIVE);
  const change = useChangeOrderStatus();

  if (orders.isError) return <ErrorState onRetry={() => orders.refetch()} />;
  if (orders.isPending) return <CardGridSkeleton count={3} />;

  const sorted = [...orders.data].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const ready = sorted.filter((o) => o.status === "ready");
  const inKitchen = sorted.filter((o) => o.status !== "ready");

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Lleva a la mesa lo que cocina marcó como listo. Al servirlo desaparece de aquí.
      </p>
      <section className="flex flex-col gap-3" aria-label="Listos para servir">
        <h2 className="font-bold text-ink">Listos para servir · {ready.length}</h2>
        {ready.length === 0 && <EmptyState icon={ClipboardList} title="Nada listo por ahora" />}
        <ul className="flex flex-col gap-3">
          <AnimatePresence initial={false} mode="popLayout">
            {ready.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                now={now}
                action={
                  <Button
                    className="min-h-11"
                    disabled={change.isPending}
                    onClick={() => change.mutate({ order, status: "served" })}
                  >
                    <CheckCheck />
                    Servido
                  </Button>
                }
              />
            ))}
          </AnimatePresence>
        </ul>
      </section>
      <section className="flex flex-col gap-3" aria-label="En cocina">
        <h2 className="font-bold text-ink">En cocina · {inKitchen.length}</h2>
        {inKitchen.length === 0 && (
          <p className="text-sm text-muted-foreground">Sin pedidos en cocina.</p>
        )}
        <ul className="flex flex-col gap-3">
          <AnimatePresence initial={false} mode="popLayout">
            {inKitchen.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                now={now}
                action={
                  order.status === "pending" ? (
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{STATUS_LABEL.pending}</Badge>
                      <ConfirmDialog
                        title={`¿Cancelar el pedido de la mesa ${order.table_number}?`}
                        description="Cocina aún no lo empezó. Esta acción no se puede deshacer."
                        confirmLabel="Cancelar pedido"
                        onConfirm={() => change.mutate({ order, status: "cancelled" })}
                        trigger={
                          <Button variant="ghost" className="min-h-11 text-muted-foreground">
                            <X />
                            Cancelar
                          </Button>
                        }
                      />
                    </div>
                  ) : undefined
                }
              />
            ))}
          </AnimatePresence>
        </ul>
      </section>
    </div>
  );
}
