import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import type { Order } from "@/lib/resources/orders";
import type { TableSession } from "@/lib/resources/sessions";

export function useDraft(tableId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.draft(tableId),
    queryFn: () => api<Order | null>(`/orders/draft?table_id=${tableId}`),
    enabled,
  });
}

function useInvalidate(...keys: (readonly unknown[])[]) {
  const queryClient = useQueryClient();
  return () => keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
}

export function useOpenTable() {
  const invalidate = useInvalidate(queryKeys.sessions);
  return useMutation({
    mutationFn: (tableId: string) =>
      api<TableSession>(`/tables/${tableId}/sessions`, { method: "POST" }),
    onSuccess: invalidate,
    onError: (error) => toast.error(error.message),
  });
}

export function useCloseSession() {
  const invalidate = useInvalidate(queryKeys.sessions, queryKeys.calls);
  return useMutation({
    mutationFn: (sessionId: string) =>
      api<TableSession>(`/sessions/${sessionId}/close`, { method: "POST" }),
    onSuccess: () => {
      invalidate();
      toast.success("Mesa cerrada");
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useAddDraftItem(tableId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (menuItemId: string) =>
      api<Order>("/orders/draft/items", {
        method: "POST",
        body: { menu_item_id: menuItemId, table_id: tableId },
      }),
    onSuccess: (order) => queryClient.setQueryData(queryKeys.draft(tableId), order),
    onError: (error) => toast.error(error.message),
  });
}

export function useRemoveDraftLine(tableId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (lineId: string) =>
      api<Order>(`/orders/draft/items/${lineId}?table_id=${tableId}`, { method: "DELETE" }),
    onSuccess: (order) => queryClient.setQueryData(queryKeys.draft(tableId), order),
    onError: (error) => toast.error(error.message),
  });
}

export function useSendToKitchen(tableId: string) {
  const invalidate = useInvalidate(queryKeys.draft(tableId), queryKeys.allOrders);
  return useMutation({
    mutationFn: (orderId: string) => api<Order>(`/orders/${orderId}/confirm`, { method: "POST" }),
    onSuccess: () => {
      invalidate();
      toast.success("Pedido enviado a cocina");
    },
    onError: (error) => toast.error(error.message),
  });
}
