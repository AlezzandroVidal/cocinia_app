import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { getSupabase } from "@/lib/supabase";
import { queryKeys } from "@/lib/query-keys";

export function useAuthSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") queryClient.clear();
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);
}
