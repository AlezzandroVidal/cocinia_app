import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { SalesReport } from "@/features/admin/api-reports";
import { ChartTooltip } from "@/features/admin/components/charts/chart-tooltip";
import { CHART } from "@/features/admin/components/charts/chart-theme";

export function HoursChart({ data }: { data: SalesReport["by_hour"] }) {
  const rows = data.map((h) => ({ ...h, label: `${h.hour}:00` }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke={CHART.grid} />
        <XAxis
          dataKey="label"
          tick={CHART.tick}
          tickLine={false}
          axisLine={{ stroke: CHART.grid }}
        />
        <YAxis
          tick={CHART.tick}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={32}
        />
        <Tooltip
          cursor={{ fill: CHART.cursor }}
          content={({ active, payload }) => {
            const hour = payload?.[0]?.payload as (typeof rows)[number] | undefined;
            return (
              <ChartTooltip
                active={active && Boolean(hour)}
                title={hour && `${hour.label} – ${hour.hour + 1}:00`}
                rows={hour ? [{ label: "Pedidos", value: String(hour.orders) }] : []}
              />
            );
          }}
        />
        <Bar dataKey="orders" fill={CHART.mark} maxBarSize={CHART.barSize} radius={CHART.radius} />
      </BarChart>
    </ResponsiveContainer>
  );
}
