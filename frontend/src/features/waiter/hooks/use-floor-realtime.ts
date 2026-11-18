import { useRestaurantId } from "@/lib/auth/use-staff-profile";
import { queryKeys } from "@/lib/query-keys";
import { useRealtimeInvalidate, type RealtimeChange } from "@/lib/realtime";
import { playAlert } from "@/lib/sound";

function alertOnNewCall(change: RealtimeChange) {
  if (change.eventType === "INSERT") playAlert();
}

export function useFloorRealtime() {
  const restaurantId = useRestaurantId();
  useRealtimeInvalidate("table_sessions", restaurantId, [queryKeys.sessions]);
  useRealtimeInvalidate("waiter_calls", restaurantId, [queryKeys.calls], alertOnNewCall);
  useRealtimeInvalidate("orders", restaurantId, [queryKeys.allOrders]);
}
