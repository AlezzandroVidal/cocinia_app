import { useRestaurantId } from "@/lib/auth/use-staff-profile";
import { queryKeys } from "@/lib/query-keys";
import { useRealtimeInvalidate } from "@/lib/realtime";

// Los avisos sonoros los emite el centro de notificaciones del layout
export function useFloorRealtime() {
  const restaurantId = useRestaurantId();
  useRealtimeInvalidate("table_sessions", restaurantId, [queryKeys.sessions]);
}
