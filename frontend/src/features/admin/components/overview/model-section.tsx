import { BrainCircuit } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LossCurveChart } from "@/features/admin/components/overview/loss-curve-chart";
import { ModelScenarios } from "@/features/admin/components/overview/model-scenarios";
import { percent } from "@/lib/metrics";
import { useModelOverview } from "@/lib/resources/insights";

const OFFLINE = [
  { key: "decision", label: "Decide bien si usar una tool" },
  { key: "tool", label: "Elige la tool correcta" },
  { key: "args_exact", label: "Argumentos exactos" },
] as const;

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-background p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-bold break-words text-ink">{value}</dd>
    </div>
  );
}

const count = (n: number) => n.toLocaleString("es-PE");

export function ModelSection() {
  const card = useModelOverview().data?.fine_tuned;
  if (!card) return <Skeleton className="h-96" />;
  const { dataset, offline } = card;

  return (
    <section className="flex flex-col gap-4" aria-label="Modelo propio">
      <div className="flex items-center gap-3">
        <div className="grid size-11 place-items-center rounded-full bg-primary-50 text-primary-600">
          <BrainCircuit className="size-5" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-ink">Modelo propio · {card.name}</h2>
          <p className="text-sm text-muted-foreground">
            Llama 3.2 3B ajustado con conversaciones de Cocinia; responde si fallan los proveedores
            en la nube.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="flex flex-col gap-4 p-5">
          <h3 className="font-bold text-ink">Entrenamiento</h3>
          <dl className="grid grid-cols-2 gap-2">
            <Fact label="Modelo base" value={card.base_model.replace("unsloth/", "")} />
            <Fact label="Método" value={card.method} />
            <Fact label="Hardware" value={card.hardware} />
            <Fact label="Exportado" value={card.quantization} />
            <Fact label="Pasos · épocas" value={`${count(card.steps)} · ${card.epochs}`} />
            <Fact
              label="Duración"
              value={`${Math.floor(card.runtime_minutes / 60)} h ${card.runtime_minutes % 60} min`}
            />
            <Fact label="Pérdida" value={`${card.loss.first} → ${card.loss.last}`} />
            <Fact
              label="Ejemplos"
              value={`${count(dataset.train)} / ${count(dataset.validation)} / ${count(dataset.test)}`}
            />
          </dl>
          <p className="text-xs text-muted-foreground">
            Entrenamiento con {count(dataset.own)} conversaciones propias que ejecutan las tools
            reales y {count(dataset.external)} de {dataset.external_source}. División de
            entrenamiento, validación y prueba.
          </p>
        </Card>
        <Card className="flex flex-col gap-3 p-5 xl:col-span-2">
          <div>
            <h3 className="font-bold text-ink">Curva de pérdida</h3>
            <p className="text-sm text-muted-foreground">Promedio cada 50 pasos, en Kaggle.</p>
          </div>
          <LossCurveChart data={card.curve} />
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="flex flex-col gap-4 p-5">
          <div>
            <h3 className="font-bold text-ink">Antes y después</h3>
            <p className="text-sm text-muted-foreground">
              Primera decisión en {offline.tuned.n} casos de prueba nunca vistos.
            </p>
          </div>
          {OFFLINE.map(({ key, label }) => (
            <div key={key} className="flex flex-col gap-1.5">
              <div className="flex justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-bold text-ink tabular-nums">
                  {percent(offline.base[key])} → {percent(offline.tuned[key])}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-muted-foreground/40"
                  style={{ width: `${offline.base[key] * 100}%` }}
                />
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${offline.tuned[key] * 100}%` }}
                />
              </div>
            </div>
          ))}
        </Card>
        <ModelScenarios scenarios={card.scenarios} />
        <Card className="flex flex-col gap-3 p-5">
          <div>
            <h3 className="font-bold text-ink">Agente completo</h3>
            <p className="text-sm text-muted-foreground">
              Mismos 17 casos de evaluación para todos.
            </p>
          </div>
          <ul className="flex flex-col gap-2">
            {card.agent_eval.map((e) => (
              <li key={e.model} className="flex flex-col gap-1 rounded-md bg-background p-3">
                <div className="flex justify-between gap-2 text-sm">
                  <span className="font-semibold text-ink">{e.model}</span>
                  <span className="font-bold text-ink tabular-nums">
                    {e.passed}/{e.total}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  Latencia mediana {e.p50_s.toLocaleString("es-PE")} s
                  {e.model.startsWith("Cocinia") && " (en CPU, sin GPU)"}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </section>
  );
}
