import { Check, Clock } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { localTime } from "@/lib/dates";
import { CALL_KIND } from "@/lib/resources/call-kinds";
import { useResolveCall, type WaiterCall } from "@/lib/resources/calls";
import type { TableSession } from "@/lib/resources/sessions";
import { useNow } from "@/lib/use-now";

const DETAIL: Record<WaiterCall["kind"], string> = {
  waiter: "Pidieron que alguien se acerque a la mesa.",
  bill: "Quieren pagar. Lleva la cuenta.",
  scan: "Alguien más escaneó el QR con la mesa ocupada. Verifica que sea un acompañante.",
};

interface TableActivityProps {
  session: TableSession;
  calls: WaiterCall[];
}

export function TableActivity({ session, calls }: TableActivityProps) {
  const now = useNow();
  const resolve = useResolveCall();
  const minutes = Math.max(0, Math.round((now - Date.parse(session.opened_at)) / 60_000));

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Clock className="size-4" />
        Abierta a las {localTime(session.opened_at)} · hace {minutes} min
      </p>
      <ul className="flex flex-col gap-2" aria-label="Avisos de la mesa">
        <AnimatePresence initial={false}>
          {calls.map((call) => {
            const { label, icon: Icon } = CALL_KIND[call.kind];
            return (
              <motion.li
                key={call.id}
                layout
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-flame bg-primary-50 p-3"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-flame text-white">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <div className="font-bold text-ink">
                    {label} · {localTime(call.created_at)}
                  </div>
                  <p className="text-primary-600">{DETAIL[call.kind]}</p>
                </div>
                <Button
                  variant="outline"
                  className="min-h-11 shrink-0"
                  disabled={resolve.isPending}
                  onClick={() => resolve.mutate(call.id)}
                >
                  <Check />
                  Atendido
                </Button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
