import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CALL_KIND } from "@/lib/resources/call-kinds";
import { useResolveCall, type WaiterCall } from "@/lib/resources/calls";

const timeFormat = new Intl.DateTimeFormat("es-PE", { hour: "2-digit", minute: "2-digit" });

export function CallsList({ calls }: { calls: WaiterCall[] }) {
  const resolve = useResolveCall();
  return (
    <Card className="flex flex-col gap-3 p-5 lg:w-80">
      <h2 className="font-bold text-ink">Llamados</h2>
      {calls.length === 0 && (
        <p className="text-sm text-muted-foreground">Sin llamados pendientes.</p>
      )}
      <ul className="flex flex-col gap-2">
        {calls.map((call) => {
          const { label, icon: Icon } = CALL_KIND[call.kind];
          return (
            <li key={call.id} className="flex items-center gap-3 rounded-md bg-muted p-3">
              <Icon className="size-5 shrink-0 text-flame" />
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-semibold text-ink">
                  Mesa {call.table_number} · {label}
                </div>
                <div className="text-muted-foreground">
                  {timeFormat.format(new Date(call.created_at))}
                </div>
              </div>
              <Button
                size="icon"
                variant="outline"
                className="size-11"
                aria-label={`Marcar atendido mesa ${call.table_number}`}
                onClick={() => resolve.mutate(call.id)}
              >
                <Check />
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
