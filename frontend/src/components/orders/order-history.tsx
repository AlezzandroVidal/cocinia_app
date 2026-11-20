import { ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { localTime } from "@/lib/dates";
import type { Period } from "@/lib/periods";
import { HISTORY_PAGE, useOrderHistory, type OrderStatus } from "@/lib/resources/orders";
import { cn, formatPrice } from "@/lib/utils";

const FILTERS: { label: string; statuses: OrderStatus[] }[] = [
  { label: "Todos", statuses: [] },
  { label: "Servidos", statuses: ["served"] },
  { label: "En curso", statuses: ["pending", "preparing", "ready"] },
  { label: "Cancelados", statuses: ["cancelled"] },
];
const STATUS_LABEL: Record<OrderStatus, string> = {
  draft: "Borrador",
  pending: "Pendiente",
  preparing: "Preparando",
  ready: "Listo",
  served: "Servido",
  cancelled: "Cancelado",
};
const SOURCE_LABEL = { menu: "Carta", agent: "Asistente", staff: "Mozo" } as const;
const DATE = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit",
  month: "short",
  timeZone: "America/Lima",
});

export function OrderHistory({ period }: { period: Period }) {
  const [filter, setFilter] = useState(FILTERS[0]);
  const [page, setPage] = useState(0);
  const history = useOrderHistory(period, filter.statuses, page);
  const rows = history.data ?? [];
  const pageTotal = rows.reduce((sum, o) => sum + (o.status === "cancelled" ? 0 : o.total), 0);

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-ink">Historial de pedidos</h2>
          <p className="text-sm text-muted-foreground">Del más reciente al más antiguo.</p>
        </div>
        <div className="scrollbar-none flex max-w-full gap-1 overflow-x-auto rounded-full border bg-muted p-1">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={f === filter}
              onClick={() => {
                setFilter(f);
                setPage(0);
              }}
              className={cn(
                "min-h-9 shrink-0 rounded-full px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-ink",
                f === filter && "bg-background text-primary-600 shadow-card hover:text-primary-600",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      {history.isError ? (
        <ErrorState onRetry={() => history.refetch()} />
      ) : history.isPending ? (
        <Skeleton className="h-64" />
      ) : rows.length === 0 && page === 0 ? (
        <EmptyState icon={ReceiptText} title="Sin pedidos en este periodo" />
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Hora</TableHead>
                <TableHead>Mesa</TableHead>
                <TableHead>Platos</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{DATE.format(new Date(order.created_at))}</TableCell>
                  <TableCell className="tabular-nums">{localTime(order.created_at)}</TableCell>
                  <TableCell className="font-semibold text-ink">{order.table_number}</TableCell>
                  <TableCell className="max-w-72 truncate text-muted-foreground">
                    {order.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}
                  </TableCell>
                  <TableCell>{order.source ? SOURCE_LABEL[order.source] : "—"}</TableCell>
                  <TableCell>
                    <Badge variant={order.status === "cancelled" ? "outline" : "secondary"}>
                      {STATUS_LABEL[order.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatPrice(order.total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          Página {page + 1} · {rows.length} pedidos · {formatPrice(pageTotal)}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={rows.length < HISTORY_PAGE}
            onClick={() => setPage(page + 1)}
          >
            Siguiente
            <ChevronRight />
          </Button>
        </div>
      </div>
    </Card>
  );
}
