import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { CHART, moneyTick } from "@/components/charts/chart-theme";
import type { SalesReport } from "@/features/admin/api-reports";
import { formatPrice } from "@/lib/utils";

export function TableSalesChart({ data }: { data: SalesReport["by_table"] }) {
  const rows = data.map((t) => ({ ...t, label: `Mesa ${t.table_number}` }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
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
          tickFormatter={moneyTick}
          width={72}
        />
        <Tooltip
          cursor={{ fill: CHART.cursor }}
          content={({ active, payload }) => {
            const row = payload?.[0]?.payload as (typeof rows)[number] | undefined;
            return (
              <ChartTooltip
                active={active && Boolean(row)}
                title={row?.label}
                rows={
                  row
                    ? [
                        { label: "Ventas", value: formatPrice(row.total) },
                        { label: "Pedidos", value: String(row.orders) },
                      ]
                    : []
                }
              />
            );
          }}
        />
        <Bar
          dataKey="total"
          fill={CHART.mark}
          maxBarSize={CHART.barSize * 2}
          radius={CHART.radius}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
