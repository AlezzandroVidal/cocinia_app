import { ChartCard } from "@/components/charts/chart-card";
import { Stat } from "@/components/feedback/stat";
import type { InsightsSummary } from "@/lib/resources/insights";
import { HealthBanner } from "@/features/insights/components/health-banner";
import { LatencyChart } from "@/features/insights/components/latency-chart";
import { TableCard } from "@/features/insights/components/table-card";
import { SOURCE_LABEL } from "@/features/insights/lib/format";
import { formatMs, satisfaction } from "@/lib/metrics";
import { formatPrice } from "@/lib/utils";

const count = (n: number) => n.toLocaleString("es-PE");

export function MetricsView({ data }: { data: InsightsSummary }) {
  const { performance: perf, conversion } = data;
  const staff = data.conversations - (data.by_actor.customer ?? 0);
  return (
    <div className="flex flex-col gap-4">
      <HealthBanner health={data.health} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Conversaciones"
          value={count(data.conversations)}
          hint={`${count(data.by_actor.customer ?? 0)} de comensales · ${count(staff)} del personal`}
        />
        <Stat
          label="Conversión del bot"
          value={`${conversion.rate.toLocaleString("es-PE")} %`}
          hint={`${conversion.sessions_with_bot_order} de ${conversion.chat_sessions} mesas con chat pidieron por el bot`}
        />
        <Stat
          label="Latencia mediana"
          value={formatMs(perf.p50_ms)}
          hint={`p95: ${formatMs(perf.p95_ms)}`}
        />
        <Stat
          label="Satisfacción"
          value={satisfaction(perf.thumbs_up, perf.thumbs_down)}
          hint={`${perf.thumbs_up} 👍 · ${perf.thumbs_down} 👎`}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="Latencia por día"
          description="Mediana del tiempo de respuesta del modelo"
          empty={perf.p50_ms == null}
          emptyText="El asistente aún no respondió en este periodo."
          chart={<LatencyChart data={data.by_day} />}
          columns={["Fecha", "Respuestas", "p50", "p95", "Errores", "Respaldo", "Tokens"]}
          rows={data.by_day.map((d) => [
            d.date,
            d.replies,
            formatMs(d.p50_ms),
            formatMs(d.p95_ms),
            d.errors,
            d.failovers,
            count(d.tokens_in + d.tokens_out),
          ])}
        />
        <TableCard
          title="Ticket: bot vs. manual"
          description="Pedidos enviados a cocina según su origen"
          columns={["Origen", "Pedidos", "Ventas", "Ticket promedio"]}
          rows={data.tickets.map((t) => [
            SOURCE_LABEL[t.source],
            count(t.orders),
            formatPrice(t.total),
            formatPrice(t.average_ticket),
          ])}
          emptyText="Sin pedidos en este periodo."
        />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <TableCard
          title="Versiones del prompt"
          description="Compara cada cambio de instrucciones"
          columns={["Versión", "Respuestas", "p50", "Satisf.", "Errores"]}
          rows={data.prompt_versions.map((v) => [
            v.version,
            v.replies,
            formatMs(v.p50_ms),
            satisfaction(v.thumbs_up, v.thumbs_down),
            v.errors,
          ])}
          emptyText="Sin respuestas todavía."
        />
        <TableCard
          title="Proveedores"
          description={`Configurados: ${data.health.configured_providers.join(", ") || "ninguno"}`}
          columns={["Proveedor", "Respuestas", "p50", "Respaldo"]}
          rows={data.providers.map((p) => [p.provider, p.replies, formatMs(p.p50_ms), p.failovers])}
          emptyText="Ningún proveedor respondió todavía."
        />
        <TableCard
          title="Herramientas"
          description="Qué hace el agente con más frecuencia"
          columns={["Tool", "Llamadas", "Fallidas"]}
          rows={data.tools.map((t) => [t.name, t.calls, t.errors])}
          emptyText="El agente aún no usó herramientas."
        />
      </div>
    </div>
  );
}
