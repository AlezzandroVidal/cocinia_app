import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";
import type { Order } from "@/lib/resources/orders";
import type { Bill } from "@/lib/resources/sessions";

export type PublicCategory = Schemas["PublicCategory"];
export type PublicRestaurant = Schemas["PublicRestaurantOut"];
export type TableSessionGrant = Schemas["TableSessionOut"];

// El comensal no tiene Realtime: se consulta seguido para ver lo que piden otros en la mesa
const ORDERS_POLL_MS = 10_000;
const MENU_POLL_MS = 60_000;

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
      refetchInterval: MENU_POLL_MS,
    }),
    draft: useQuery({
      queryKey: customerKeys.draft,
      queryFn: () => api<Order | null>("/orders/draft", options),
      refetchInterval: ORDERS_POLL_MS,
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

interface AddDishInput {
  menu_item_id: string;
  name: string;
  quantity: number;
  notes: string | null;
}

export function useCustomerActions(session: string) {
  const queryClient = useQueryClient();
  const setDraft = (order: Order) => queryClient.setQueryData(customerKeys.draft, order);
  const onError = (error: Error) => toast.error(error.message);
  const tableSession = session;

  return {
    add: useMutation({
      mutationFn: ({ menu_item_id, quantity, notes }: AddDishInput) =>
        api<Order>("/orders/draft/items", {
          method: "POST",
          body: { menu_item_id, quantity, notes },
          tableSession,
        }),
      onSuccess: setDraft,
      onError,
    }),
    remove: useMutation({
      mutationFn: (lineId: string) =>
        api<Order>(`/orders/draft/items/${lineId}`, { method: "DELETE", tableSession }),
      onSuccess: setDraft,
      onError,
    }),
    note: useMutation({
      mutationFn: (notes: string | null) =>
        api<Order>("/orders/draft/notes", { method: "PUT", body: { notes }, tableSession }),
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
      // El aviso es la celebración de pantalla completa (OrderCelebration)
      // Sin esperar la recarga: la celebración aparece al instante
      onSuccess: () => void queryClient.invalidateQueries({ queryKey: customerKeys.all }),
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
