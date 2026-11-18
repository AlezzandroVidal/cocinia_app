import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export type WaiterCall = Schemas["CallOut"];

export function useOpenCalls() {
  return useQuery({ queryKey: queryKeys.calls, queryFn: () => api<WaiterCall[]>("/calls") });
}

export function useResolveCall() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<WaiterCall>(`/calls/${id}/resolve`, { method: "PATCH" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.calls }),
    onError: (error) => toast.error(error.message),
  });
}
