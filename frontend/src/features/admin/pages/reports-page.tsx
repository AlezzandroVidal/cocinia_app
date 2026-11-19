import { useState } from "react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSalesReport, type ReportDays } from "@/features/admin/api-reports";
import { ChartCard } from "@/features/admin/components/charts/chart-card";
import { HoursChart } from "@/features/admin/components/charts/hours-chart";
import { SalesByDayChart } from "@/features/admin/components/charts/sales-by-day-chart";
import { TopItemsChart } from "@/features/admin/components/charts/top-items-chart";
import { formatPrice } from "@/lib/utils";

const PERIODS: { days: ReportDays; label: string }[] = [
  { days: 1, label: "Hoy" },
  { days: 7, label: "7 días" },
  { days: 30, label: "30 días" },
];

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-5">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-3xl font-extrabold tracking-tight text-ink">{value}</div>
    </Card>
  );
}

export function ReportsPage() {
  const [days, setDays] = useState<ReportDays>(7);
  const report = useSalesReport(days);
  const period = (
    <Tabs value={String(days)} onValueChange={(v) => setDays(Number(v) as ReportDays)}>
      <TabsList aria-label="Periodo">
        {PERIODS.map((p) => (
          <TabsTrigger key={p.days} value={String(p.days)}>
            {p.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Reportes"
        description="Ventas con IGV incluido, por día, plato y hora."
        actions={period}
      />
      {report.isError ? (
        <ErrorState onRetry={() => report.refetch()} />
      ) : report.isPending ? (
        <CardGridSkeleton count={3} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Stat label="Ventas" value={formatPrice(report.data.total)} />
            <Stat label="Pedidos" value={report.data.orders.toLocaleString("es-PE")} />
            <Stat label="Ticket promedio" value={formatPrice(report.data.average_ticket)} />
          </div>
          {days > 1 && (
            <ChartCard
              title="Ventas por día"
              empty={report.data.orders === 0}
              chart={<SalesByDayChart data={report.data.by_day} />}
              columns={["Fecha", "Pedidos", "Ventas"]}
              rows={report.data.by_day.map((d) => [d.date, d.orders, formatPrice(d.total)])}
            />
          )}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ChartCard
              title="Platos más pedidos"
              description="Unidades vendidas"
              empty={report.data.top_items.length === 0}
              chart={<TopItemsChart data={report.data.top_items} />}
              columns={["Plato", "Unidades", "Ventas"]}
              rows={report.data.top_items.map((i) => [i.name, i.quantity, formatPrice(i.total)])}
            />
            <ChartCard
              title="Horas pico"
              description="Pedidos según la hora de llegada"
              empty={report.data.by_hour.length === 0}
              chart={<HoursChart data={report.data.by_hour} />}
              columns={["Hora", "Pedidos"]}
              rows={report.data.by_hour.map((h) => [`${h.hour}:00`, h.orders])}
            />
          </div>
        </>
      )}
    </div>
  );
}
