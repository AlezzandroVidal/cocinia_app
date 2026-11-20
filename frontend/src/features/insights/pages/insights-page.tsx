import { useState } from "react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUnanswered } from "@/features/insights/api";
import { useInsightsSummary } from "@/lib/resources/insights";
import { ConversationList } from "@/features/insights/components/conversation-list";
import { MetricsView } from "@/features/insights/components/metrics-view";
import { UnansweredList } from "@/features/insights/components/unanswered-list";

const PERIODS = [
  { days: 1, label: "Hoy" },
  { days: 7, label: "7 días" },
  { days: 30, label: "30 días" },
];

export function InsightsPage() {
  const [days, setDays] = useState(7);
  const summary = useInsightsSummary(days);
  const pending = useUnanswered().data?.length ?? 0;
  const period = (
    <Tabs value={String(days)} onValueChange={(v) => setDays(Number(v))}>
      <TabsList aria-label="Periodo">
        {PERIODS.map((p) => (
          <TabsTrigger key={p.days} value={String(p.days)}>
            {p.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Rendimiento del bot"
        description="Cómo responde el asistente, cuánto vende y qué le falta saber."
        actions={period}
      />
      <Tabs defaultValue="metrics" className="gap-4">
        <TabsList aria-label="Sección">
          <TabsTrigger value="metrics">Métricas</TabsTrigger>
          <TabsTrigger value="conversations">Conversaciones</TabsTrigger>
          <TabsTrigger value="unanswered">
            Sin respuesta
            {pending > 0 && (
              <span className="ml-1.5 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
                {pending}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="metrics">
          {summary.isError ? (
            <ErrorState onRetry={() => summary.refetch()} />
          ) : summary.isPending ? (
            <CardGridSkeleton count={4} />
          ) : (
            <MetricsView data={summary.data} />
          )}
        </TabsContent>
        <TabsContent value="conversations">
          <ConversationList days={days} />
        </TabsContent>
        <TabsContent value="unanswered">
          <UnansweredList />
        </TabsContent>
      </Tabs>
    </div>
  );
}
