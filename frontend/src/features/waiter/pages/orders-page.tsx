import { useState } from "react";

import { DateRangeFilter } from "@/components/filters/date-range-filter";
import { PageHeader } from "@/components/feedback/page-header";
import { OrderHistory } from "@/components/orders/order-history";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LiveOrders } from "@/features/waiter/components/live-orders";
import { PAST_PRESETS, periodQuery } from "@/lib/periods";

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
