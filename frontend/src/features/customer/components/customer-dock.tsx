import { ShoppingBag } from "lucide-react";

import { Fueguito } from "@/components/brand/fueguito";
import { Button } from "@/components/ui/button";
import { OrderCountBadge } from "@/features/customer/components/order-count-badge";
import type { DraftSummary } from "@/features/customer/lib/draft-summary";
import { cn, formatPrice } from "@/lib/utils";

interface CustomerDockProps {
  summary: DraftSummary;
  /** En pantallas grandes el chat ya está a la vista y solo queda el pedido */
  showAssistant: boolean;
  onOpenAssistant: () => void;
  onOpenCart: () => void;
}

// Barra fija abajo: no tapa los platos y deja las dos acciones al alcance del pulgar
export function CustomerDock({
  summary,
  showAssistant,
  onOpenAssistant,
  onOpenCart,
}: CustomerDockProps) {
  const hasOrder = summary.count > 0;
  if (!showAssistant && !hasOrder) return null;

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t bg-canvas/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md",
        "lg:right-[calc(26rem+3rem)] lg:left-6 lg:border-none lg:bg-transparent lg:px-0 lg:backdrop-blur-none",
      )}
    >
      <div className="mx-auto flex max-w-lg items-center gap-2 lg:max-w-none">
        {showAssistant && (
          <Button
            size="lg"
            aria-label="Abrir el asistente"
            onClick={onOpenAssistant}
            className={cn(
              "shrink-0 bg-ink text-background shadow-card hover:bg-ink/90",
              hasOrder ? "size-12 p-0" : "flex-1 justify-start pl-2",
            )}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-cream">
              <Fueguito pose="wave" float className="h-8 w-auto" />
            </span>
            {!hasOrder && "Pregúntale a Fueguito"}
          </Button>
        )}
        {hasOrder && (
          <Button
            size="lg"
            onClick={onOpenCart}
            className="min-w-0 flex-1 justify-between shadow-card"
            aria-label={`Ver pedido, ${summary.count} ${summary.count === 1 ? "plato" : "platos"}`}
          >
            <span className="flex items-center gap-2">
              <ShoppingBag />
              Ver pedido
              <OrderCountBadge count={summary.count} className="bg-background text-primary-700" />
            </span>
            <span className="tabular-nums">{formatPrice(summary.total)}</span>
          </Button>
        )}
      </div>
    </div>
  );
}
