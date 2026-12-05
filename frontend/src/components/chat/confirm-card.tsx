import { LoaderCircle, Send } from "lucide-react";

import { OrderNote } from "@/components/orders/order-note";
import { Button } from "@/components/ui/button";
import type { ChatConfirm } from "@/lib/agent/chat-state";

interface ConfirmCardProps {
  confirm: ChatConfirm;
  busy: boolean;
  done: boolean;
  onConfirm: () => void;
  onEdit: () => void;
}

export function ConfirmCard({ confirm, busy, done, onConfirm, onEdit }: ConfirmCardProps) {
  return (
    <div className="flex w-full max-w-md flex-col gap-3 rounded-lg border border-primary bg-primary-50 p-3">
      <ul className="text-sm text-ink">
        {confirm.lines.map((line) => (
          <li key={line.line_id}>
            {line.quantity} × {line.name}
            {line.notes && <span className="text-primary-600"> · {line.notes}</span>}
          </li>
        ))}
      </ul>
      <OrderNote note={confirm.note ?? null} className="bg-background" />
      <div className="font-bold text-ink">Total S/ {confirm.total}</div>
      {done ? (
        <p className="text-sm font-semibold text-success">Enviado a cocina ✓</p>
      ) : (
        <div className="flex gap-2">
          <Button className="flex-1" disabled={busy} onClick={onConfirm}>
            {busy ? <LoaderCircle className="animate-spin" /> : <Send />}
            Confirmar pedido
          </Button>
          <Button variant="outline" onClick={onEdit}>
            Editar
          </Button>
        </div>
      )}
    </div>
  );
}
