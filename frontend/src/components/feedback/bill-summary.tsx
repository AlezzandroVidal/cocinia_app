import type { Bill } from "@/lib/resources/sessions";
import { cn, formatPrice } from "@/lib/utils";

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div
      className={cn("flex justify-between", strong ? "text-lg font-extrabold text-ink" : "text-sm")}
    >
      <span>{label}</span>
      <span>{formatPrice(value)}</span>
    </div>
  );
}

export function BillSummary({ bill }: { bill: Bill }) {
  return (
    <div className="flex flex-col gap-2">
      {bill.lines.length === 0 && (
        <p className="text-sm text-muted-foreground">Aún no hay pedidos enviados a cocina.</p>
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
  );
}
