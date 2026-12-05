import { toast } from "sonner";

import type { ChatCartChange } from "@/lib/agent/chat-state";

const NOTICE_ID = "order-change";

export function notifyOrderChange({ change, name, quantity }: ChatCartChange, onView: () => void) {
  // Mismo id: varios platos seguidos actualizan un solo aviso en vez de apilarlos
  toast.success(change === "added" ? "Añadido a tu pedido" : "Quitado de tu pedido", {
    id: NOTICE_ID,
    description: `${quantity} × ${name}`,
    duration: 2500,
    action: { label: "Ver pedido", onClick: onView },
  });
}
