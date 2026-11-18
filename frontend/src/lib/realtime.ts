import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";

import { getSupabase } from "@/lib/supabase";

type RealtimeTable = "orders" | "order_items" | "waiter_calls" | "table_sessions";
export type RealtimeChange = RealtimePostgresChangesPayload<Record<string, unknown>>;

export function useRealtimeInvalidate(
  table: RealtimeTable,
  restaurantId: string | undefined,
  keys: QueryKey[],
  onChange?: (change: RealtimeChange) => void,
) {
  const queryClient = useQueryClient();
  const keysId = JSON.stringify(keys);
  const handleChange = useEffectEvent((change: RealtimeChange) => {
    keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
    onChange?.(change);
  });

  useEffect(() => {
    if (!restaurantId) return;
    const channel = getSupabase()
      .channel(`${table}:${restaurantId}:${keysId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table, filter: `restaurant_id=eq.${restaurantId}` },
        handleChange,
      )
      .subscribe();
    return () => {
      getSupabase().removeChannel(channel);
    };
  }, [table, restaurantId, keysId]);
}
