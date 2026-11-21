import { Skeleton } from "@/components/ui/skeleton";
import { localTime } from "@/lib/dates";
import { useSessionTimeline } from "@/lib/resources/sessions";
import { cn } from "@/lib/utils";

import { visitEvents } from "./visit-events";

interface VisitTimelineProps {
  sessionId: string;
  currentOrderId: string;
}

export function VisitTimeline({ sessionId, currentOrderId }: VisitTimelineProps) {
  const visit = useSessionTimeline(sessionId);
  if (visit.isPending) return <Skeleton className="h-32" />;
  if (visit.isError) {
    return <p className="text-sm text-muted-foreground">No pudimos cargar la visita.</p>;
  }

  return (
    <ol className="flex flex-col" aria-label="Línea de tiempo de la visita">
      {visitEvents(visit.data).map((event, index, all) => {
        const current = event.orderId === currentOrderId;
        return (
          <li key={event.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "mt-1.5 size-2.5 shrink-0 rounded-full",
                  current ? "bg-primary ring-4 ring-primary-50" : "bg-line",
                )}
              />
              {index < all.length - 1 && <span className="w-px flex-1 bg-line" />}
            </div>
            <div className="flex min-w-0 flex-1 items-start justify-between gap-2 pb-4 text-sm">
              <div className="min-w-0">
                <div className={cn("font-semibold text-ink", current && "text-primary-600")}>
                  {event.title}
                  {current && " (este)"}
                </div>
                {event.detail && <div className="text-muted-foreground">{event.detail}</div>}
              </div>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {localTime(event.at)}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
