import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { SalesReport } from "@/features/admin/api-reports";
import { ChartTooltip } from "@/features/admin/components/charts/chart-tooltip";
import { CHART, moneyTick } from "@/features/admin/components/charts/chart-theme";
import { formatPrice } from "@/lib/utils";

const dayLabel = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const fullDay = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

export function SalesByDayChart({ data }: { data: SalesReport["by_day"] }) {
  const rows = data.map((d) => ({ ...d, label: dayLabel.format(new Date(d.date)) }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 8 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke={CHART.grid} />
        <XAxis
          dataKey="label"
          tick={CHART.tick}
          tickLine={false}
          axisLine={{ stroke: CHART.grid }}
          minTickGap={16}
        />
        <YAxis
          tick={CHART.tick}
          tickLine={false}
          axisLine={false}
          tickFormatter={moneyTick}
          width={72}
        />
        <Tooltip
          cursor={{ fill: CHART.cursor }}
          content={({ active, payload }) => {
            const day = payload?.[0]?.payload as (typeof rows)[number] | undefined;
            return (
              <ChartTooltip
                active={active && Boolean(day)}
                title={day && fullDay.format(new Date(day.date))}
                rows={
                  day
                    ? [
                        { label: "Ventas", value: formatPrice(day.total) },
                        { label: "Pedidos", value: String(day.orders) },
                      ]
                    : []
                }
              />
            );
          }}
        />
        <Bar
          dataKey="total"
          name="Ventas"
          fill={CHART.mark}
          maxBarSize={CHART.barSize}
          radius={CHART.radius}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
