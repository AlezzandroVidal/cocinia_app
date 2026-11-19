import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";
import type { Order } from "@/lib/resources/orders";
import type { Bill } from "@/lib/resources/sessions";

export type PublicCategory = Schemas["PublicCategory"];
export type PublicRestaurant = Schemas["PublicRestaurantOut"];
export type TableSessionGrant = Schemas["TableSessionOut"];

const ORDERS_POLL_MS = 10_000;

export const customerKeys = {
  all: ["customer"] as const,
  restaurant: ["customer", "restaurant"] as const,
  menu: ["customer", "menu"] as const,
  draft: ["customer", "draft"] as const,
  orders: ["customer", "orders"] as const,
  bill: ["customer", "bill"] as const,
};

export function exchangeQr(qrToken: string) {
  return api<TableSessionGrant>("/public/session", {
    method: "POST",
    body: { qr_token: qrToken },
    anonymous: true,
  });
}

// Se adelantan mientras se carga la pantalla de la carta
export function prefetchCustomerData(queryClient: QueryClient, session: string) {
  const options = { tableSession: session };
  queryClient.prefetchQuery({
    queryKey: customerKeys.menu,
    queryFn: () => api<PublicCategory[]>("/public/menu", options),
  });
  queryClient.prefetchQuery({
    queryKey: customerKeys.restaurant,
    queryFn: () => api<PublicRestaurant>("/public/restaurant", options),
  });
  queryClient.prefetchQuery({
    queryKey: customerKeys.draft,
    queryFn: () => api<Order | null>("/orders/draft", options),
  });
}

export function useCustomerQueries(session: string) {
  const options = { tableSession: session };
  return {
    restaurant: useQuery({
      queryKey: customerKeys.restaurant,
      queryFn: () => api<PublicRestaurant>("/public/restaurant", options),
    }),
    menu: useQuery({
      queryKey: customerKeys.menu,
      queryFn: () => api<PublicCategory[]>("/public/menu", options),
    }),
    draft: useQuery({
      queryKey: customerKeys.draft,
      queryFn: () => api<Order | null>("/orders/draft", options),
    }),
    orders: useQuery({
      queryKey: customerKeys.orders,
      queryFn: () => api<Order[]>("/orders/mine", options),
      refetchInterval: ORDERS_POLL_MS,
    }),
  };
}

export function useBill(session: string, enabled: boolean) {
  return useQuery({
    queryKey: customerKeys.bill,
    queryFn: () => api<Bill>("/public/bill", { tableSession: session }),
    enabled,
  });
}

export function useCustomerActions(session: string) {
  const queryClient = useQueryClient();
  const setDraft = (order: Order) => queryClient.setQueryData(customerKeys.draft, order);
  const onError = (error: Error) => toast.error(error.message);
  const tableSession = session;

  return {
    add: useMutation({
      mutationFn: (body: { menu_item_id: string; quantity: number; notes: string | null }) =>
        api<Order>("/orders/draft/items", { method: "POST", body, tableSession }),
      onSuccess: setDraft,
      onError,
    }),
    remove: useMutation({
      mutationFn: (lineId: string) =>
        api<Order>(`/orders/draft/items/${lineId}`, { method: "DELETE", tableSession }),
      onSuccess: setDraft,
      onError,
    }),
    send: useMutation({
      mutationFn: ({ orderId, source }: { orderId: string; source: "menu" | "agent" }) =>
        api<Order>(`/orders/${orderId}/confirm`, {
          method: "POST",
          body: { source },
          tableSession,
        }),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: customerKeys.all });
        toast.success("¡Pedido enviado!", {
          description: "Cocina ya lo tiene. Te avisamos aquí cuando esté listo.",
        });
      },
      onError,
    }),
    call: useMutation({
      mutationFn: (kind: "waiter" | "bill") =>
        api("/calls", { method: "POST", body: { kind }, tableSession }),
      onSuccess: (_, kind) =>
        toast.success(kind === "bill" ? "Pedimos tu cuenta" : "Avisamos al mozo", {
          description: "En un momento te atienden.",
        }),
      onError,
    }),
  };
}
