import { CheckCheck, ClipboardList } from "lucide-react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useFloorRealtime } from "@/features/waiter/hooks/use-floor-realtime";
import { useChangeOrderStatus, useOrders, type Order } from "@/lib/resources/orders";

const STATUS_LABEL = { pending: "Pendiente", preparing: "Preparando", ready: "Listo" } as const;
const ACTIVE = ["pending", "preparing", "ready"] as const;

function OrderRow({ order, onServe }: { order: Order; onServe?: () => void }) {
  return (
    <Card className="flex flex-wrap items-center gap-4 p-4">
      <div className="text-lg font-extrabold text-ink">Mesa {order.table_number}</div>
      <ul className="flex-1 text-sm text-muted-foreground">
        {order.items.map((line) => (
          <li key={line.id}>
            {line.quantity} × {line.name}
          </li>
        ))}
      </ul>
      {onServe ? (
        <Button className="min-h-11" onClick={onServe}>
          <CheckCheck />
          Servido
        </Button>
      ) : (
        <span className="text-sm font-semibold text-muted-foreground">
          {STATUS_LABEL[order.status as keyof typeof STATUS_LABEL]}
        </span>
      )}
    </Card>
  );
}

export function OrdersPage() {
  useFloorRealtime();
  const orders = useOrders(ACTIVE);
  const change = useChangeOrderStatus();
  const ready = (orders.data ?? []).filter((o) => o.status === "ready");
  const inKitchen = (orders.data ?? []).filter((o) => o.status !== "ready");

  if (orders.isError) return <ErrorState onRetry={() => orders.refetch()} />;
  if (orders.isPending) return <CardGridSkeleton count={3} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Pedidos" description="Lleva a la mesa lo que cocina marcó como listo." />
      <section className="flex flex-col gap-3">
        <h2 className="font-bold text-ink">Listos para servir</h2>
        {ready.length === 0 ? (
          <EmptyState icon={ClipboardList} title="Nada listo por ahora" />
        ) : (
          ready.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              onServe={() => change.mutate({ id: order.id, status: "served" })}
            />
          ))
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-bold text-ink">En cocina</h2>
        {inKitchen.length === 0 && (
          <p className="text-sm text-muted-foreground">Sin pedidos en cocina.</p>
        )}
        {inKitchen.map((order) => (
          <OrderRow key={order.id} order={order} />
        ))}
      </section>
    </div>
  );
}
