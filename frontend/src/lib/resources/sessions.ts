import { useQuery } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export type TableSession = Schemas["SessionOut"];
export type Bill = Schemas["BillOut"];
export type SessionTimeline = Schemas["SessionTimelineOut"];

export function useOpenSessions() {
  return useQuery({
    queryKey: queryKeys.sessions,
    queryFn: () => api<TableSession[]>("/sessions"),
  });
}

export function useBill(sessionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.bill(sessionId ?? ""),
    queryFn: () => api<Bill>(`/sessions/${sessionId}/bill`),
    enabled: Boolean(sessionId),
  });
}

export function useSessionTimeline(sessionId: string | null | undefined) {
  return useQuery({
    queryKey: [...queryKeys.sessions, "timeline", sessionId],
    queryFn: () => api<SessionTimeline>(`/sessions/${sessionId}/timeline`),
    enabled: Boolean(sessionId),
  });
}
