import { ArrowRight } from "lucide-react";
import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MeterRow } from "@/features/admin/components/overview/meter-row";
import { formatMs, satisfaction } from "@/lib/metrics";
import { useInsightsSummary, useModelOverview } from "@/lib/resources/insights";

const PROVIDER_LABEL: Record<string, string> = {
  gemini: "Gemini",
  groq: "Groq",
  openrouter: "OpenRouter",
  ollama: "Ollama · modelo propio",
};

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-background p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg font-extrabold text-ink">{value}</div>
    </div>
  );
}

export function AssistantSnapshot() {
  const summary = useInsightsSummary(7).data;
  const providers = useModelOverview().data?.providers;
  const tools = [...(summary?.tools ?? [])].sort((a, b) => b.calls - a.calls).slice(0, 5);

  return (
    <Card className="flex flex-col gap-5 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-ink">Asistente IA</h2>
          <p className="text-sm text-muted-foreground">Últimos 7 días</p>
        </div>
        <Link
          to="/staff/admin/assistant"
          className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:underline"
        >
          Detalle <ArrowRight className="size-4" />
        </Link>
      </div>
      {summary ? (
        <div className="grid grid-cols-2 gap-2">
          <Figure label="Conversaciones" value={summary.conversations.toLocaleString("es-PE")} />
          <Figure
            label="Conversión a pedido"
            value={`${summary.conversion.rate.toLocaleString("es-PE")} %`}
          />
          <Figure label="Latencia mediana" value={formatMs(summary.performance.p50_ms)} />
          <Figure
            label="Satisfacción"
            value={satisfaction(summary.performance.thumbs_up, summary.performance.thumbs_down)}
          />
        </div>
      ) : (
        <Skeleton className="h-36" />
      )}
      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink">Tools más usadas</h3>
        {summary && tools.length === 0 && (
          <p className="text-sm text-muted-foreground">El asistente aún no usó tools.</p>
        )}
        {tools.map((tool) => (
          <MeterRow
            key={tool.name}
            label={tool.name}
            value={tool.calls}
            max={tools[0].calls}
            display={tool.calls.toLocaleString("es-PE")}
          />
        ))}
      </section>
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-bold text-ink">Cadena de proveedores</h3>
        <p className="text-xs text-muted-foreground">
          Si uno falla o se queda sin cuota, responde el siguiente.
        </p>
        <ol className="flex flex-wrap gap-2">
          {providers?.map((p, index) => (
            <li key={p.name}>
              <Badge variant={index === 0 ? "default" : "outline"} className="gap-1.5 px-3 py-1">
                {index + 1}. {PROVIDER_LABEL[p.name] ?? p.name}
                <span className="font-normal opacity-75">{p.model}</span>
              </Badge>
            </li>
          ))}
        </ol>
        {providers?.length === 0 && (
          <p className="text-sm text-danger">No hay proveedores configurados.</p>
        )}
      </section>
    </Card>
  );
}
