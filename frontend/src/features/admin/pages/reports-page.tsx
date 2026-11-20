import { useState } from "react";

import { ChartCard } from "@/components/charts/chart-card";
import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Stat } from "@/components/feedback/stat";
import { DateRangeFilter } from "@/components/filters/date-range-filter";
import { OrderHistory } from "@/components/orders/order-history";
import { useSalesReport } from "@/features/admin/api-reports";
import { HoursChart } from "@/features/admin/components/charts/hours-chart";
import { SalesByDayChart } from "@/features/admin/components/charts/sales-by-day-chart";
import { TableSalesChart } from "@/features/admin/components/charts/table-sales-chart";
import { TopItemsChart } from "@/features/admin/components/charts/top-items-chart";
import { PAST_PRESETS, periodLabel, periodQuery } from "@/lib/periods";
import { formatPrice } from "@/lib/utils";

const count = (n: number) => n.toLocaleString("es-PE");

export function ReportsPage() {
  const [period, setPeriod] = useState(PAST_PRESETS[1].period);
  const report = useSalesReport(period);
  const data = report.data;
  const best = data?.by_table.reduce<(typeof data.by_table)[number] | null>(
    (top, t) => (!top || t.total > top.total ? t : top),
    null,
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Reportes"
        description={`Ventas con IGV incluido · ${periodLabel(period)}`}
        actions={<DateRangeFilter value={period} onChange={setPeriod} presets={PAST_PRESETS} />}
      />
      {report.isError ? (
        <ErrorState onRetry={() => report.refetch()} />
      ) : !data ? (
        <CardGridSkeleton count={3} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Ventas" value={formatPrice(data.total)} hint={`${data.days} días`} />
            <Stat label="Pedidos" value={count(data.orders)} />
            <Stat label="Ticket promedio" value={formatPrice(data.average_ticket)} />
            <Stat
              label="Mesa que más vendió"
              value={best ? `Mesa ${best.table_number}` : "—"}
              hint={best ? formatPrice(best.total) : undefined}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ChartCard
              title="Ventas por día"
              empty={data.orders === 0}
              chart={<SalesByDayChart data={data.by_day} />}
              columns={["Fecha", "Pedidos", "Ventas"]}
              rows={data.by_day.map((d) => [d.date, d.orders, formatPrice(d.total)])}
            />
            <ChartCard
              title="Ventas por mesa"
              description="Pedidos y monto de cada mesa"
              empty={data.by_table.length === 0}
              chart={<TableSalesChart data={data.by_table} />}
              columns={["Mesa", "Pedidos", "Ventas"]}
              rows={data.by_table.map((t) => [t.table_number, t.orders, formatPrice(t.total)])}
            />
            <ChartCard
              title="Platos más pedidos"
              description="Unidades vendidas"
              empty={data.top_items.length === 0}
              chart={<TopItemsChart data={data.top_items} />}
              columns={["Plato", "Unidades", "Ventas"]}
              rows={data.top_items.map((i) => [i.name, i.quantity, formatPrice(i.total)])}
            />
            <ChartCard
              title="Horas pico"
              description="Pedidos según la hora de llegada"
              empty={data.by_hour.length === 0}
              chart={<HoursChart data={data.by_hour} />}
              columns={["Hora", "Pedidos"]}
              rows={data.by_hour.map((h) => [`${h.hour}:00`, h.orders])}
            />
          </div>
          <OrderHistory key={periodQuery(period)} period={period} />
        </>
      )}
    </div>
  );
}
