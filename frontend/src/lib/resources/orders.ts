import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";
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

export function useChangeOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      api<Order>(`/orders/${id}/status`, { method: "PATCH", body: { status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.allOrders }),
    onError: (error) => toast.error(error.message),
  });
}
