import { useRestaurantId } from "@/lib/auth/use-staff-profile";
import { queryKeys } from "@/lib/query-keys";
import { useRealtimeInvalidate, type RealtimeChange } from "@/lib/realtime";
import { playAlert } from "@/lib/sound";

function alertOnNewOrder(change: RealtimeChange) {
  if (change.eventType === "UPDATE" && change.new.status === "pending") playAlert();
}

export function useKitchenRealtime() {
  const restaurantId = useRestaurantId();
  useRealtimeInvalidate("orders", restaurantId, [queryKeys.allOrders], alertOnNewOrder);
}
