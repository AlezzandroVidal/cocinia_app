import { useState } from "react";
import { CheckCheck, ClipboardList } from "lucide-react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { DateRangeFilter } from "@/components/filters/date-range-filter";
import { PageHeader } from "@/components/feedback/page-header";
import { OrderHistory } from "@/components/orders/order-history";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFloorRealtime } from "@/features/waiter/hooks/use-floor-realtime";
import { PAST_PRESETS, periodQuery } from "@/lib/periods";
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
  const [period, setPeriod] = useState(PAST_PRESETS[0].period);
  return (
    <Tabs defaultValue="live" className="gap-6">
      <PageHeader
        title="Pedidos"
        description="Lo que está en curso y el historial por fechas."
        actions={
          <TabsList aria-label="Vista de pedidos">
            <TabsTrigger value="live">En curso</TabsTrigger>
            <TabsTrigger value="history">Historial</TabsTrigger>
          </TabsList>
        }
      />
      <TabsContent value="live">
        <LiveOrders />
      </TabsContent>
      <TabsContent value="history" className="flex flex-col gap-4">
        <DateRangeFilter value={period} onChange={setPeriod} presets={PAST_PRESETS} />
        <OrderHistory key={periodQuery(period)} period={period} />
      </TabsContent>
    </Tabs>
  );
}

function LiveOrders() {
  useFloorRealtime();
  const orders = useOrders(ACTIVE);
  const change = useChangeOrderStatus();
  const ready = (orders.data ?? []).filter((o) => o.status === "ready");
  const inKitchen = (orders.data ?? []).filter((o) => o.status !== "ready");

  if (orders.isError) return <ErrorState onRetry={() => orders.refetch()} />;
  if (orders.isPending) return <CardGridSkeleton count={3} />;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Lleva a la mesa lo que cocina marcó como listo.
      </p>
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
