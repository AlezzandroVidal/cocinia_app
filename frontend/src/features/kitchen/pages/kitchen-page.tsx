import { ChefHat } from "lucide-react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { TicketCard } from "@/features/kitchen/components/ticket-card";
import { useKitchenRealtime } from "@/features/kitchen/hooks/use-kitchen-realtime";
import { useNow } from "@/features/kitchen/hooks/use-now";
import { useChangeOrderStatus, useOrders, type OrderStatus } from "@/lib/resources/orders";

const COLUMNS: { status: OrderStatus; title: string }[] = [
  { status: "pending", title: "Pendiente" },
  { status: "preparing", title: "Preparando" },
  { status: "ready", title: "Listo" },
];
const STATUSES = COLUMNS.map((c) => c.status);

export function KitchenPage() {
  useKitchenRealtime();
  const now = useNow();
  const orders = useOrders(STATUSES);
  const change = useChangeOrderStatus();

  if (orders.isError) return <ErrorState onRetry={() => orders.refetch()} />;
  if (orders.isPending) return <CardGridSkeleton count={3} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Cocina" description="Los pedidos llegan solos; no hace falta recargar." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {COLUMNS.map((column) => {
          const tickets = orders.data.filter((o) => o.status === column.status);
          return (
            <section key={column.status} className="flex flex-col gap-3" aria-label={column.title}>
              <h2 className="flex items-center justify-between font-bold text-ink">
                {column.title}
                <span className="rounded-full bg-card px-2.5 text-sm">{tickets.length}</span>
              </h2>
              {tickets.length === 0 && (
                <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                  <ChefHat className="size-6" />
                  Vacío
                </div>
              )}
              {tickets.map((order) => (
                <TicketCard
                  key={order.id}
                  order={order}
                  now={now}
                  busy={change.isPending}
                  onAdvance={(status) => change.mutate({ id: order.id, status })}
                />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
