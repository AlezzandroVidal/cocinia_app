import { toast } from "sonner";

import type { StaffRole } from "@/lib/auth/roles";
import { useRestaurantId } from "@/lib/auth/use-staff-profile";
import { notifications, type NotificationKind } from "@/lib/notifications";
import { queryKeys } from "@/lib/query-keys";
import { useRealtimeInvalidate, type RealtimeChange } from "@/lib/realtime";
import type { WaiterCall } from "@/lib/resources/calls";
import { useTables } from "@/lib/resources/tables";
import { playAlert } from "@/lib/sound";

const FRONT: StaffRole[] = ["admin", "waiter"];
const KITCHEN: StaffRole[] = ["admin", "kitchen"];
const CALL_TEXT: Record<WaiterCall["kind"], [NotificationKind, string]> = {
  waiter: ["call", "llama al mozo"],
  bill: ["bill", "pide la cuenta"],
  scan: ["scan", "ya estaba ocupada y escanearon su QR"],
};

function notify(kind: NotificationKind, title: string) {
  notifications.push(kind, title);
  playAlert();
  toast.info(title);
}

export function useStaffNotifications(role: StaffRole) {
  const restaurantId = useRestaurantId();
  const tables = useTables().data ?? [];
  const tableLabel = (id: unknown) => `Mesa ${tables.find((t) => t.id === id)?.number ?? "?"}`;

  const onCall = (change: RealtimeChange) => {
    if (!FRONT.includes(role) || change.eventType !== "INSERT") return;
    const kind = change.new.kind as keyof typeof CALL_TEXT;
    const [type, text] = CALL_TEXT[kind] ?? CALL_TEXT.waiter;
    notify(type, `${tableLabel(change.new.table_id)} ${text}`);
  };

  const onOrder = (change: RealtimeChange) => {
    if (change.eventType !== "UPDATE") return;
    const table = tableLabel(change.new.table_id);
    if (change.new.status === "pending" && KITCHEN.includes(role))
      notify("order", `Nuevo pedido · ${table}`);
    if (change.new.status === "ready" && FRONT.includes(role))
      notify("ready", `Pedido listo · ${table}`);
  };

  useRealtimeInvalidate("waiter_calls", restaurantId, [queryKeys.calls], onCall);
  useRealtimeInvalidate("orders", restaurantId, [queryKeys.allOrders], onOrder);
}
