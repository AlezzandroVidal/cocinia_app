import { Timer } from "lucide-react";

import { longWaits } from "@/features/waiter/lib/long-waits";
import { useOrders } from "@/lib/resources/orders";
import { useNow } from "@/lib/use-now";

const IN_KITCHEN = ["pending", "preparing"] as const;

export function WaitAlert() {
  const now = useNow();
  const waits = longWaits(useOrders(IN_KITCHEN).data ?? [], now);
  if (!waits.length) return null;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-2 rounded-lg border border-flame bg-primary-50 p-3 text-sm text-primary-600"
    >
      <Timer className="size-4 shrink-0" />
      {waits.map((w) => (
        <span key={w.table} className="font-semibold">
          Mesa {w.table} espera hace {w.minutes} min
        </span>
      ))}
    </div>
  );
}
