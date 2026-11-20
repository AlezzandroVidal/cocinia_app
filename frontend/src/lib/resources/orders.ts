import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";
import { periodQuery, type Period } from "@/lib/periods";
import { queryKeys } from "@/lib/query-keys";

export type Order = Schemas["OrderOut"];
export type OrderStatus = Order["status"];

export function useOrders(statuses: readonly OrderStatus[]) {
  const query = new URLSearchParams(statuses.map((s) => ["status", s]));
  query.set("limit", "100");
  return useQuery({
    queryKey: queryKeys.orders(statuses),
    queryFn: () => api<Order[]>(`/orders?${query}`),
  });
}

export const HISTORY_PAGE = 25;

export function useOrderHistory(period: Period, statuses: readonly OrderStatus[], page: number) {
  const query = new URLSearchParams(statuses.map((s) => ["status", s]));
  query.set("limit", String(HISTORY_PAGE));
  query.set("offset", String(page * HISTORY_PAGE));
  return useQuery({
    queryKey: [...queryKeys.allOrders, "history", period, statuses, page],
    queryFn: () => api<Order[]>(`/orders/history?${periodQuery(period)}&${query}`),
    placeholderData: (previous) => previous,
  });
}

export function useChangeOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      api<Order>(`/orders/${id}/status`, { method: "PATCH", body: { status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.allOrders }),
    onError: (error) => toast.error(error.message),
  });
}
