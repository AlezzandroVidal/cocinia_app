import { CircleHelp, MessageSquarePlus, X } from "lucide-react";
import { useState } from "react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useDismissQuestion, useUnanswered, type Unanswered } from "@/features/insights/api";
import { AnswerPanel } from "@/features/insights/components/answer-panel";

const WHEN = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Lima",
});

export function UnansweredList() {
  const questions = useUnanswered();
  const dismiss = useDismissQuestion();
  const [answering, setAnswering] = useState<Unanswered | null>(null);

  if (questions.isError) return <ErrorState onRetry={() => questions.refetch()} />;
  if (questions.isPending) return <CardGridSkeleton count={2} />;
  if (questions.data.length === 0)
    return (
      <EmptyState
        icon={CircleHelp}
        title="Nada pendiente"
        description="Cuando el asistente no encuentre un dato en la base de conocimiento, la pregunta aparecerá aquí."
      />
    );

  return (
    <>
      <ul className="flex flex-col gap-2">
        {questions.data.map((q) => (
          <li key={q.id}>
            <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">{q.question}</p>
                <p className="text-xs text-muted-foreground">
                  {WHEN.format(new Date(q.created_at))}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button className="min-h-11" onClick={() => setAnswering(q)}>
                  <MessageSquarePlus />
                  Responder
                </Button>
                <Button
                  variant="outline"
                  className="min-h-11"
                  aria-label="Descartar pregunta"
                  disabled={dismiss.isPending}
                  onClick={() => dismiss.mutate(q.id)}
                >
                  <X />
                  Descartar
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <AnswerPanel question={answering} onClose={() => setAnswering(null)} />
    </>
  );
}
