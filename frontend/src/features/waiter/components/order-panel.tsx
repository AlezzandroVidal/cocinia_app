import { LoaderCircle, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Order } from "@/lib/resources/orders";
import { formatPrice } from "@/lib/utils";

interface OrderPanelProps {
  tableNumber: number;
  order: Order | null | undefined;
  onRemove: (lineId: string) => void;
  onSend: (orderId: string) => void;
  sending: boolean;
}

export function OrderPanel({ tableNumber, order, onRemove, onSend, sending }: OrderPanelProps) {
  const lines = order?.items ?? [];
  return (
    <Card className="flex h-fit w-full shrink-0 flex-col gap-5 p-5 lg:sticky lg:top-6 lg:w-80">
      <div>
        <div className="font-bold text-ink">Pedido en curso</div>
        <div className="text-lg font-extrabold text-ink">Mesa {tableNumber}</div>
      </div>

      <ul className="flex flex-col gap-3">
        {lines.length === 0 && <li className="text-sm text-muted-foreground">Aún sin platos.</li>}
        {lines.map((line) => (
          <li key={line.id} className="flex items-center gap-3 text-sm">
            <span className="grid size-7 place-items-center rounded-full bg-muted text-xs font-semibold">
              {line.quantity}
            </span>
            <span className="flex-1 font-medium text-ink">{line.name}</span>
            <span className="font-semibold">{formatPrice(line.unit_price * line.quantity)}</span>
            <Button
              variant="ghost"
              size="icon"
              className="size-11 text-muted-foreground hover:text-danger"
              aria-label={`Quitar ${line.name}`}
              onClick={() => onRemove(line.id)}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between border-t pt-4">
        <span className="text-lg font-bold text-ink">Total</span>
        <span className="text-xl font-extrabold text-ink" data-testid="order-total">
          {formatPrice(order?.total ?? 0)}
        </span>
      </div>

      <Button
        size="lg"
        disabled={!order || lines.length === 0 || sending}
        onClick={() => order && onSend(order.id)}
      >
        {sending && <LoaderCircle className="animate-spin" />}
        Enviar a cocina
      </Button>
    </Card>
  );
}
