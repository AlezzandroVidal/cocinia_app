import { ChefHat, ChevronRight } from "lucide-react";
import { useState } from "react";

import { BottomSheet } from "@/components/feedback/bottom-sheet";
import { OrdersTracker } from "@/features/customer/components/orders-tracker";
import { headlineStatus, stepIndex } from "@/features/customer/lib/order-steps";
import type { Order } from "@/lib/resources/orders";
import { cn } from "@/lib/utils";

const HEADLINE: Record<string, string> = {
  ready: "Listo para servir",
  preparing: "En cocina",
  pending: "Recibido",
  served: "Servido",
};

// Barra de una línea: el estado a la vista sin empujar la carta; el detalle se abre aparte
export function OrdersBar({ orders }: { orders: Order[] }) {
  const [open, setOpen] = useState(false);
  const visible = orders.filter((order) => stepIndex(order.status) >= 0);
  const status = headlineStatus(visible.map((order) => order.status));
  if (!status) return null;
  const ready = status === "ready";
  const active = status !== "served";

  return (
    <section aria-label="Tus pedidos">
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title="Tus pedidos"
        description={`${visible.length} ${visible.length === 1 ? "pedido" : "pedidos"} de esta visita. Se actualiza solo.`}
        trigger={
          <button
            type="button"
            className={cn(
              "flex min-h-12 w-full items-center gap-3 rounded-lg border bg-card px-4 text-left transition-transform duration-150 ease-out-strong active:scale-[0.98]",
              ready && "border-success bg-success/10",
            )}
          >
            <ChefHat className={cn("size-5 shrink-0", ready ? "text-success" : "text-primary")} />
            <span className="flex-1 text-sm text-muted-foreground">
              Tus pedidos ·{" "}
              <span className={cn("font-bold", ready ? "text-success" : "text-ink")}>
                {HEADLINE[status]}
              </span>
            </span>
            {active && (
              <span className="relative flex size-2.5" aria-hidden>
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
              </span>
            )}
            <ChevronRight className="size-4 text-muted-foreground" />
          </button>
        }
      >
        <OrdersTracker orders={visible} />
      </BottomSheet>
    </section>
  );
}
