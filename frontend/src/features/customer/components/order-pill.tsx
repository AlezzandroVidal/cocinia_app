import { ShoppingBag } from "lucide-react";

import { OrderCountBadge } from "@/features/customer/components/order-count-badge";

interface OrderPillProps {
  count: number;
  onOpen: () => void;
}

// Dentro del chat: el comensal ve su pedido sin salir de la conversación
export function OrderPill({ count, onOpen }: OrderPillProps) {
  if (count === 0) return null;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Ver tu pedido, ${count} ${count === 1 ? "plato" : "platos"}`}
      className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary-50 pr-2 pl-3 text-primary-700 transition-transform duration-150 ease-out-strong active:scale-[0.97]"
    >
      <ShoppingBag className="size-4" />
      <OrderCountBadge count={count} className="bg-primary text-primary-foreground" />
    </button>
  );
}
