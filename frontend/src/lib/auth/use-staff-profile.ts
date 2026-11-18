import { useQuery } from "@tanstack/react-query";

import { fetchProfile } from "@/lib/auth/api";
import { queryKeys } from "@/lib/query-keys";

export function useStaffProfile() {
  return useQuery({ queryKey: queryKeys.profile, queryFn: fetchProfile, staleTime: Infinity });
}

export function useRestaurantId() {
  return useStaffProfile().data?.restaurantId;
}
