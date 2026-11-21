import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";
import { periodQuery, type Period } from "@/lib/periods";
import { queryKeys } from "@/lib/query-keys";
import { STATUS_LABEL, undoTarget } from "@/lib/resources/order-flow";

export type Order = Schemas["OrderOut"];
export type OrderStatus = Order["status"];
export type OrderHistoryPage = Schemas["OrderHistoryOut"];

export function useOrders(statuses: readonly OrderStatus[]) {
  const query = new URLSearchParams(statuses.map((s) => ["status", s]));
  query.set("limit", "100");
  return useQuery({
    queryKey: queryKeys.orders(statuses),
    queryFn: () => api<Order[]>(`/orders?${query}`),
  });
}

export const HISTORY_PAGE = 25;

interface HistoryFilter {
  period: Period;
  statuses: readonly OrderStatus[];
  tableId: string | null;
  page: number;
}

export function useOrderHistory({ period, statuses, tableId, page }: HistoryFilter) {
  const query = new URLSearchParams(statuses.map((s) => ["status", s]));
  query.set("limit", String(HISTORY_PAGE));
  query.set("offset", String(page * HISTORY_PAGE));
  if (tableId) query.set("table_id", tableId);
  return useQuery({
    queryKey: [...queryKeys.allOrders, "history", period, statuses, tableId, page],
    queryFn: () => api<OrderHistoryPage>(`/orders/history?${periodQuery(period)}&${query}`),
    placeholderData: (previous) => previous,
  });
}

interface StatusChange {
  order: Order;
  status: OrderStatus;
}

export function useChangeOrderStatus() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ order, status }: StatusChange) =>
      api<Order>(`/orders/${order.id}/status`, { method: "PATCH", body: { status } }),
    onSuccess: (updated, { order, status }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.allOrders });
      const back = undoTarget(order.status, status);
      if (!back) return;
      // Un toque por error en un tablero con prisa se corrige sin buscar el pedido
      toast.success(`Mesa ${order.table_number} · ${STATUS_LABEL[status]}`, {
        action: {
          label: "Deshacer",
          onClick: () => mutation.mutate({ order: updated, status: back }),
        },
      });
    },
    onError: (error) => toast.error(error.message),
  });
  return mutation;
}
