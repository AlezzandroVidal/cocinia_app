import { Trash2, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { computeTotals, type OrderLine } from "@/features/waiter/lib/totals";
import { formatPrice } from "@/lib/utils";

interface OrderPanelProps {
  tableNumber: number;
  lines: OrderLine[];
  onRemove: (id: string) => void;
  onSend: () => void;
}

export function OrderPanel({ tableNumber, lines, onRemove, onSend }: OrderPanelProps) {
  const { subtotal, total } = computeTotals(lines);

  return (
    <Card className="flex h-fit w-full shrink-0 flex-col gap-5 p-5 lg:w-80">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-bold text-ink">Pedido en curso</div>
          <div className="text-lg font-extrabold text-ink">Mesa {tableNumber}</div>
        </div>
        <div className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
          <Users className="size-5" />
        </div>
      </div>

      <ul className="flex flex-col gap-3">
        {lines.length === 0 && <li className="text-sm text-muted-foreground">Aún sin platos.</li>}
        {lines.map((line, index) => (
          <li key={line.id} className="flex items-center gap-3 text-sm">
            <span className="grid size-6 place-items-center rounded-full bg-muted text-xs font-semibold">
              {line.quantity}
            </span>
            <span className="flex-1 font-medium text-ink">{line.name}</span>
            <span className="font-semibold">{formatPrice(line.price * line.quantity)}</span>
            <button
              aria-label={`Quitar ${line.name} (línea ${index + 1})`}
              onClick={() => onRemove(line.id)}
              className="text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>

      <Input placeholder="Añadir una nota…" />

      <div className="flex items-center justify-between border-t pt-4">
        <span className="text-lg font-bold text-ink">Total</span>
        <span className="text-xl font-extrabold text-ink" data-subtotal={subtotal}>
          {formatPrice(total)}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <Button variant="soft" size="lg">
          Guardar
        </Button>
        <Button size="lg" onClick={onSend} disabled={lines.length === 0}>
          Enviar a cocina
        </Button>
      </div>
    </Card>
  );
}
