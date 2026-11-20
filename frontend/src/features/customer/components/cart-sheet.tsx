import { LoaderCircle, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";

import { BottomSheet } from "@/components/feedback/bottom-sheet";
import { Button } from "@/components/ui/button";
import type { Order } from "@/lib/resources/orders";
import { formatPrice } from "@/lib/utils";

interface CartSheetProps {
  draft: Order | null | undefined;
  sending: boolean;
  onRemove: (lineId: string) => void;
  onSend: (orderId: string) => void;
}

export function CartSheet({ draft, sending, onRemove, onSend }: CartSheetProps) {
  const [open, setOpen] = useState(false);
  const lines = draft?.items ?? [];
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  if (!draft || count === 0) return null;

  return (
    <BottomSheet
      open={open}
      onOpenChange={setOpen}
      title="Tu pedido"
      description="Lo comparten todos en la mesa. Revísalo antes de enviarlo."
      trigger={
        <Button
          size="lg"
          className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-lg justify-between shadow-card lg:right-[calc(26rem+3rem)] lg:left-6 lg:mx-0 lg:max-w-none"
        >
          <span className="flex items-center gap-2">
            <ShoppingBag />
            Ver pedido · {count}
          </span>
          <span>{formatPrice(draft.total)}</span>
        </Button>
      }
      footer={
        <Button size="lg" disabled={sending} onClick={() => onSend(draft.id)}>
          {sending && <LoaderCircle className="animate-spin" />}
          Enviar a cocina · {formatPrice(draft.total)}
        </Button>
      }
    >
      <ul className="flex flex-col gap-3">
        {lines.map((line) => (
          <li key={line.id} className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold">
              {line.quantity}
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-medium text-ink">{line.name}</div>
              {line.notes && <div className="text-sm text-primary-600">{line.notes}</div>}
            </div>
            <span className="font-semibold">{formatPrice(line.unit_price * line.quantity)}</span>
            <Button
              variant="ghost"
              size="icon"
              className="size-11 hover:text-danger"
              aria-label={`Quitar ${line.name}`}
              onClick={() => onRemove(line.id)}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
