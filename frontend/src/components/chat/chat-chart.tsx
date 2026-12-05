import { TrendingDown, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { CHART, moneyTick } from "@/components/charts/chart-theme";
import type { ChatChart as Chart } from "@/lib/agent/chat-state";
import { cn, formatPrice } from "@/lib/utils";

const PERIOD = { today: "Hoy", week: "Últimos 7 días", month: "Últimos 30 días" };

function format(value: number | string, unit: string | undefined) {
  if (typeof value === "string") return value;
  return unit === "money" ? formatPrice(value) : value.toLocaleString("es-PE");
}

function Kpis({ kpis }: { kpis: NonNullable<Chart["kpis"]> }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="flex flex-col gap-0.5 rounded-md bg-muted p-3">
          <dt className="text-xs text-muted-foreground">{kpi.label}</dt>
          <dd className="truncate text-lg font-extrabold text-ink tabular-nums">
            {format(kpi.value, kpi.unit)}
          </dd>
          {kpi.change !== null && (
            <span
              className={cn(
                "flex items-center gap-1 text-xs font-semibold",
                kpi.change >= 0 ? "text-success" : "text-danger",
              )}
            >
              {kpi.change >= 0 ? (
                <TrendingUp className="size-3.5" />
              ) : (
                <TrendingDown className="size-3.5" />
              )}
              {kpi.change > 0 ? "+" : ""}
              {kpi.change}% vs. periodo anterior
            </span>
          )}
        </div>
      ))}
    </dl>
  );
}

function Series({ chart }: { chart: Chart }) {
  const points = chart.points ?? [];
  const money = chart.unit === "money";
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke={CHART.grid} />
      <XAxis
        dataKey="label"
        tick={CHART.tick}
        tickLine={false}
        axisLine={{ stroke: CHART.grid }}
        minTickGap={8}
      />
      <YAxis
        tick={CHART.tick}
        tickLine={false}
        axisLine={false}
        width={money ? 80 : 32}
        allowDecimals={false}
        tickFormatter={money ? moneyTick : undefined}
      />
      <Tooltip
        cursor={{ fill: CHART.cursor }}
        content={({ active, payload }) => {
          const point = payload?.[0]?.payload as (typeof points)[number] | undefined;
          return (
            <ChartTooltip
              active={active && Boolean(point)}
              title={point?.label}
              rows={point ? [{ label: chart.title, value: format(point.value, chart.unit) }] : []}
            />
          );
        }}
      />
    </>
  );
  if (points.length === 0)
    return <p className="text-sm text-muted-foreground">Sin datos en este periodo.</p>;
  return (
    <ResponsiveContainer width="100%" height={200}>
      {chart.kind === "line" ? (
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          {axes}
          <Line type="monotone" dataKey="value" stroke={CHART.mark} strokeWidth={2} dot={false} />
        </LineChart>
      ) : (
        <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          {axes}
          <Bar dataKey="value" fill={CHART.mark} maxBarSize={CHART.barSize} radius={CHART.radius} />
        </BarChart>
      )}
    </ResponsiveContainer>
  );
}

export function ChatChart({ chart }: { chart: Chart }) {
  return (
    <figure className="flex flex-col gap-3 rounded-lg border bg-card p-3">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-bold text-ink">{chart.title}</span>
        <span className="text-xs text-muted-foreground">{PERIOD[chart.period]}</span>
      </figcaption>
      {chart.kind === "kpis" ? <Kpis kpis={chart.kpis ?? []} /> : <Series chart={chart} />}
    </figure>
  );
}
