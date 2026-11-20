import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CHART } from "@/components/charts/chart-theme";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import type { FineTunedCard } from "@/lib/resources/insights";

const loss = (value: number | null | undefined) => (value == null ? "—" : value.toFixed(3));

// La validación es dos órdenes de magnitud menor: va en su propio eje para que se vea su caída
export function LossCurveChart({ data }: { data: FineTunedCard["curve"] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={CHART.grid} />
        <XAxis
          dataKey="step"
          tick={CHART.tick}
          tickLine={false}
          axisLine={{ stroke: CHART.grid }}
        />
        <YAxis yAxisId="train" tick={CHART.tick} tickLine={false} axisLine={false} width={40} />
        <YAxis
          yAxisId="validation"
          orientation="right"
          tick={CHART.tick}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as FineTunedCard["curve"][number] | undefined;
            return (
              <ChartTooltip
                active={active && Boolean(point)}
                title={point && `Paso ${point.step}`}
                rows={
                  point
                    ? [
                        { label: "Entrenamiento", value: loss(point.train) },
                        { label: "Validación", value: loss(point.validation) },
                      ]
                    : []
                }
              />
            );
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: CHART.axis }} />
        <Line
          yAxisId="train"
          dataKey="train"
          name="Entrenamiento"
          stroke={CHART.mark}
          strokeWidth={2}
          dot={false}
        />
        <Line
          yAxisId="validation"
          dataKey="validation"
          name="Validación (eje derecho)"
          stroke={CHART.ink}
          strokeWidth={2}
          strokeDasharray="4 4"
          dot={{ r: 3 }}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
