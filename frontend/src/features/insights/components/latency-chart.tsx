import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { CHART } from "@/components/charts/chart-theme";
import type { InsightsSummary } from "@/features/insights/api";
import { formatMs } from "@/features/insights/lib/format";

const DAY = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", timeZone: "UTC" });

export function LatencyChart({ data }: { data: InsightsSummary["by_day"] }) {
  const rows = data.map((d) => ({ ...d, label: DAY.format(new Date(d.date)) }));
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
          width={48}
          tickFormatter={(v: number) => formatMs(v)}
        />
        <Tooltip
          cursor={{ fill: CHART.cursor }}
          content={({ active, payload }) => {
            const day = payload?.[0]?.payload as (typeof rows)[number] | undefined;
            return (
              <ChartTooltip
                active={active && Boolean(day)}
                title={day?.label}
                rows={
                  day
                    ? [
                        { label: "Mediana (p50)", value: formatMs(day.p50_ms) },
                        { label: "p95", value: formatMs(day.p95_ms) },
                        { label: "Respuestas", value: String(day.replies) },
                      ]
                    : []
                }
              />
            );
          }}
        />
        <Bar dataKey="p50_ms" fill={CHART.mark} maxBarSize={CHART.barSize} radius={CHART.radius} />
      </BarChart>
    </ResponsiveContainer>
  );
}
