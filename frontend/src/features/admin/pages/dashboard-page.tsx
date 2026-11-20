import {
  BellRing,
  CalendarDays,
  ChefHat,
  Coins,
  Receipt,
  ShoppingBag,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";

import { ChartCard } from "@/components/charts/chart-card";
import { PageHeader } from "@/components/feedback/page-header";
import { useSalesReport } from "@/features/admin/api-reports";
import { HoursChart } from "@/features/admin/components/charts/hours-chart";
import { SalesByDayChart } from "@/features/admin/components/charts/sales-by-day-chart";
import { TopItemsChart } from "@/features/admin/components/charts/top-items-chart";
import { AssistantSnapshot } from "@/features/admin/components/overview/assistant-snapshot";
import { KpiTile } from "@/features/admin/components/overview/kpi-tile";
import { ModelSection } from "@/features/admin/components/overview/model-section";
import { ServiceNow } from "@/features/admin/components/overview/service-now";
import { localDay } from "@/lib/dates";
import { useOpenCalls } from "@/lib/resources/calls";
import { useOrders } from "@/lib/resources/orders";
import { useReservations } from "@/lib/resources/reservations";
import { useOpenSessions } from "@/lib/resources/sessions";
import { useTables } from "@/lib/resources/tables";
import { formatPrice } from "@/lib/utils";

const ACTIVE = ["pending", "preparing", "ready"] as const;
const today = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "America/Lima",
});

export function DashboardPage() {
  const day = useSalesReport(1).data;
  const week = useSalesReport(7).data;
  const tables = useTables().data?.filter((t) => t.is_active);
  const sessions = useOpenSessions().data;
  const orders = useOrders(ACTIVE).data;
  const calls = useOpenCalls().data;
  const reservations = useReservations({ start: localDay(), end: localDay() }).data?.filter(
    (r) => r.status !== "cancelled",
  );
  const guests = reservations?.reduce((sum, r) => sum + r.party_size, 0);
  const bills = calls?.filter((c) => c.kind === "bill").length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Resumen"
        description={`Cómo va el restaurante · ${today.format(new Date())}`}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile
          icon={Coins}
          label="Ventas de hoy"
          value={day && formatPrice(day.total)}
          hint={day && `${day.orders} pedidos servidos`}
          to="/staff/admin/reports"
        />
        <KpiTile
          icon={Receipt}
          label="Ticket promedio hoy"
          value={day && formatPrice(day.average_ticket)}
          hint={week && `7 días: ${formatPrice(week.average_ticket)}`}
          to="/staff/admin/reports"
        />
        <KpiTile
          icon={TrendingUp}
          label="Ventas de 7 días"
          value={week && formatPrice(week.total)}
          hint={week && `${week.orders} pedidos`}
          to="/staff/admin/reports"
        />
        <KpiTile
          icon={ShoppingBag}
          label="Plato estrella (7 días)"
          value={week && (week.top_items[0]?.name ?? "—")}
          hint={week?.top_items[0] && `${week.top_items[0].quantity} unidades`}
          to="/staff/admin/menu"
        />
        <KpiTile
          icon={UtensilsCrossed}
          label="Mesas ocupadas"
          value={tables && sessions ? `${sessions.length} / ${tables.length}` : undefined}
          hint={
            tables && sessions
              ? `${Math.round((sessions.length / Math.max(1, tables.length)) * 100)} % del salón`
              : undefined
          }
          to="/staff/floor"
        />
        <KpiTile
          icon={ChefHat}
          label="Pedidos en curso"
          value={orders?.length.toString()}
          hint={orders && `${orders.filter((o) => o.status === "ready").length} listos para servir`}
          to="/staff/kitchen"
        />
        <KpiTile
          icon={BellRing}
          label="Llamados pendientes"
          value={calls?.length.toString()}
          hint={bills !== undefined ? `${bills} piden la cuenta` : undefined}
          to="/staff/floor"
        />
        <KpiTile
          icon={CalendarDays}
          label="Reservas de hoy"
          value={reservations?.length.toString()}
          hint={guests !== undefined ? `${guests} comensales esperados` : undefined}
          to="/staff/reservations"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ChartCard
            title="Ventas de la semana"
            description="Con IGV, por día"
            empty={!week || week.orders === 0}
            chart={week && <SalesByDayChart data={week.by_day} />}
            columns={["Fecha", "Pedidos", "Ventas"]}
            rows={(week?.by_day ?? []).map((d) => [d.date, d.orders, formatPrice(d.total)])}
          />
        </div>
        <ServiceNow />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard
          title="Platos más pedidos"
          description="Unidades en 7 días"
          empty={!week || week.top_items.length === 0}
          chart={week && <TopItemsChart data={week.top_items} />}
          columns={["Plato", "Unidades", "Ventas"]}
          rows={(week?.top_items ?? []).map((i) => [i.name, i.quantity, formatPrice(i.total)])}
        />
        <ChartCard
          title="Horas pico"
          description="Pedidos según la hora, 7 días"
          empty={!week || week.by_hour.length === 0}
          chart={week && <HoursChart data={week.by_hour} />}
          columns={["Hora", "Pedidos"]}
          rows={(week?.by_hour ?? []).map((h) => [`${h.hour}:00`, h.orders])}
        />
        <AssistantSnapshot />
      </div>
      <ModelSection />
    </div>
  );
}
