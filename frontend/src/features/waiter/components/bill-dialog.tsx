import { LoaderCircle, Receipt } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useCloseSession } from "@/features/waiter/api";
import { useBill } from "@/lib/resources/sessions";
import { formatPrice } from "@/lib/utils";

interface BillDialogProps {
  sessionId: string;
  tableNumber: number;
}

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div
      className={
        strong
          ? "flex justify-between text-lg font-extrabold text-ink"
          : "flex justify-between text-sm"
      }
    >
      <span>{label}</span>
      <span>{formatPrice(value)}</span>
    </div>
  );
}

export function BillDialog({ sessionId, tableNumber }: BillDialogProps) {
  const { data: bill, isPending } = useBill(sessionId);
  const close = useCloseSession();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="soft" className="min-h-11">
          <Receipt />
          Cuenta
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cuenta de la mesa {tableNumber}</DialogTitle>
          <DialogDescription>Precios con IGV incluido.</DialogDescription>
        </DialogHeader>
        {isPending || !bill ? (
          <Skeleton className="h-32" />
        ) : (
          <div className="flex flex-col gap-2">
            {bill.lines.length === 0 && (
              <p className="text-sm text-muted-foreground">Sin pedidos enviados a cocina.</p>
            )}
            {bill.lines.map((line) => (
              <div key={`${line.name}-${line.unit_price}`} className="flex justify-between text-sm">
                <span>
                  {line.quantity} × {line.name}
                </span>
                <span>{formatPrice(line.amount)}</span>
              </div>
            ))}
            <div className="mt-2 flex flex-col gap-1 border-t pt-3 text-muted-foreground">
              {bill.service > 0 && <Row label="Servicio" value={bill.service} />}
              <Row label="Op. gravada" value={bill.taxable} />
              <Row label="IGV" value={bill.tax} />
            </div>
            <Row label="Total" value={bill.total} strong />
          </div>
        )}
        <DialogFooter>
          <Button size="lg" disabled={close.isPending} onClick={() => close.mutate(sessionId)}>
            {close.isPending && <LoaderCircle className="animate-spin" />}
            Cobrar y cerrar mesa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
