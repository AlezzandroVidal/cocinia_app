import { LoaderCircle, ShoppingBag, Soup, Trash2 } from "lucide-react";
import { useState } from "react";

import { BottomSheet } from "@/components/feedback/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Order } from "@/lib/resources/orders";
import { formatPrice } from "@/lib/utils";

interface CartSheetProps {
  draft: Order | null | undefined;
  open: boolean;
  sending: boolean;
  onOpenChange: (open: boolean) => void;
  onRemove: (lineId: string) => void;
  onSaveNote: (note: string | null) => void;
  onSend: (orderId: string, note: string | null) => void;
}

export function CartSheet({
  draft,
  open,
  sending,
  onOpenChange,
  onRemove,
  onSaveNote,
  onSend,
}: CartSheetProps) {
  const lines = draft?.items ?? [];
  const saved = draft?.notes ?? "";
  const [note, setNote] = useState(saved);
  // La nota también la puede cambiar el asistente: se adopta la guardada cuando cambia
  const [lastSaved, setLastSaved] = useState(saved);
  if (saved !== lastSaved) {
    setLastSaved(saved);
    setNote(saved);
  }
  const typed = note.trim() || null;

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Tu pedido"
      description="Lo comparten todos en la mesa. Revísalo antes de enviarlo."
      footer={
        draft &&
        lines.length > 0 && (
          <Button size="lg" disabled={sending} onClick={() => onSend(draft.id, typed)}>
            {sending && <LoaderCircle className="animate-spin" />}
            Enviar a cocina · {formatPrice(draft.total)}
          </Button>
        )
      }
    >
      {lines.length === 0 ? (
        <p className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
          <ShoppingBag className="size-6" />
          Aún no añadiste platos. Elige de la carta o pídeselo a Cocinia.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <ul className="flex flex-col gap-3">
            {lines.map((line) => (
              <li key={line.id} className="flex items-center gap-3">
                <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md bg-muted text-muted-foreground">
                  {line.image_url ? (
                    <img src={line.image_url} alt="" className="size-full object-cover" />
                  ) : (
                    <Soup className="size-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-ink">
                    {line.quantity} × {line.name}
                  </div>
                  {line.notes && (
                    <div className="truncate text-sm text-primary-600">{line.notes}</div>
                  )}
                  <div className="text-sm font-semibold tabular-nums">
                    {formatPrice(line.unit_price * line.quantity)}
                  </div>
                </div>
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
          <Textarea
            placeholder="¿Algo más? Ej.: todo junto, es un cumpleaños, sin cubiertos…"
            maxLength={300}
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => typed !== (saved || null) && onSaveNote(typed)}
            aria-label="Nota para el pedido"
          />
        </div>
      )}
    </BottomSheet>
  );
}
