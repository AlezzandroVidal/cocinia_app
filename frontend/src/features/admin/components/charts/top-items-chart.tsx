import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { SalesReport } from "@/features/admin/api-reports";
import { ChartTooltip } from "@/features/admin/components/charts/chart-tooltip";
import { CHART } from "@/features/admin/components/charts/chart-theme";
import { formatPrice } from "@/lib/utils";

export function TopItemsChart({ data }: { data: SalesReport["top_items"] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 44)}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 0, right: 40, bottom: 0, left: 8 }}
        barCategoryGap={8}
      >
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ ...CHART.tick, fill: CHART.ink }}
          tickLine={false}
          axisLine={false}
          width={150}
        />
        <Tooltip
          cursor={{ fill: CHART.cursor }}
          content={({ active, payload }) => {
            const item = payload?.[0]?.payload as SalesReport["top_items"][number] | undefined;
            return (
              <ChartTooltip
                active={active && Boolean(item)}
                title={item?.name}
                rows={
                  item
                    ? [
                        { label: "Unidades", value: String(item.quantity) },
                        { label: "Ventas", value: formatPrice(item.total) },
                      ]
                    : []
                }
              />
            );
          }}
        />
        <Bar
          dataKey="quantity"
          fill={CHART.mark}
          maxBarSize={CHART.barSize}
          radius={CHART.radiusRight}
        >
          <LabelList dataKey="quantity" position="right" fill={CHART.axis} fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
