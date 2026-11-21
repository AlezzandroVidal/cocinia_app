import { ChevronRight, ReceiptText } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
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
import { STATUS_LABEL } from "@/lib/resources/order-flow";
import { HISTORY_PAGE, useOrderHistory, type Order } from "@/lib/resources/orders";
import { formatPrice } from "@/lib/utils";

import { HistoryFilters, STATUS_FILTERS, type StatusFilter } from "./history-filters";
import { HistoryPagination } from "./history-pagination";
import { OrderDetailPanel } from "./order-detail-panel";
import { SHORT_DATE, SOURCE_LABEL } from "./order-labels";

export function OrderHistory({ period }: { period: Period }) {
  const [status, setStatus] = useState<StatusFilter>(STATUS_FILTERS[0]);
  const [tableId, setTableId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Order | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const history = useOrderHistory({ period, statuses: status.statuses, tableId, page });
  const rows = history.data?.items ?? [];

  const open = (order: Order) => {
    setSelected(order);
    setPanelOpen(true);
  };

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div>
        <h2 className="font-bold text-ink">Historial de pedidos</h2>
        <p className="text-sm text-muted-foreground">
          Del más reciente al más antiguo. Toca un pedido para ver su detalle.
        </p>
      </div>
      <HistoryFilters
        status={status}
        tableId={tableId}
        onStatus={(next) => {
          setStatus(next);
          setPage(0);
        }}
        onTable={(next) => {
          setTableId(next);
          setPage(0);
        }}
      />
      {history.isError ? (
        <ErrorState onRetry={() => history.refetch()} />
      ) : history.isPending ? (
        <Skeleton className="h-64" />
      ) : rows.length === 0 ? (
        <EmptyState icon={ReceiptText} title="Sin pedidos con estos filtros" />
      ) : (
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
              <TableHead className="w-8">
                <span className="sr-only">Detalle</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((order) => (
              <TableRow
                key={order.id}
                tabIndex={0}
                aria-label={`Ver pedido de la mesa ${order.table_number} de las ${localTime(order.created_at)}`}
                className="cursor-pointer focus-visible:bg-muted focus-visible:outline-none"
                data-state={panelOpen && selected?.id === order.id ? "selected" : undefined}
                onClick={() => open(order)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    open(order);
                  }
                }}
              >
                <TableCell>{SHORT_DATE.format(new Date(order.created_at))}</TableCell>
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
                <TableCell>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <HistoryPagination
        page={page}
        pageSize={HISTORY_PAGE}
        total={history.data?.total ?? 0}
        onChange={setPage}
      />
      <OrderDetailPanel order={selected} open={panelOpen} onOpenChange={setPanelOpen} />
    </Card>
  );
}
