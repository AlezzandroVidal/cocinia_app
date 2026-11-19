import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";

export type InsightsSummary = Schemas["InsightsSummary"];
export type ConversationSummary = Schemas["ConversationSummary"];
export type ConversationDetail = Schemas["ConversationDetail"];
export type Unanswered = Schemas["UnansweredOut"];
export type ActorRole = ConversationSummary["actor"];

export interface ConversationFilters {
  days: number;
  role?: ActorRole;
  table?: number;
}

const keys = {
  all: ["insights"] as const,
  summary: (days: number) => ["insights", "summary", days] as const,
  conversations: (f: ConversationFilters) => ["insights", "conversations", f] as const,
  conversation: (id: string) => ["insights", "conversation", id] as const,
  unanswered: ["insights", "unanswered"] as const,
};

export const useInsightsSummary = (days: number) =>
  useQuery({
    queryKey: keys.summary(days),
    queryFn: () => api<InsightsSummary>(`/insights/summary?days=${days}`),
  });

export function useConversations(filters: ConversationFilters) {
  const params = new URLSearchParams({ days: String(filters.days) });
  if (filters.role) params.set("role", filters.role);
  if (filters.table) params.set("table", String(filters.table));
  return useQuery({
    queryKey: keys.conversations(filters),
    queryFn: () => api<ConversationSummary[]>(`/insights/conversations?${params}`),
  });
}

export const useConversation = (id: string | null) =>
  useQuery({
    queryKey: keys.conversation(id ?? ""),
    queryFn: () => api<ConversationDetail>(`/insights/conversations/${id}`),
    enabled: Boolean(id),
  });

export const useUnanswered = () =>
  useQuery({ queryKey: keys.unanswered, queryFn: () => api<Unanswered[]>("/insights/unanswered") });

function useResolve<TVars>(fn: (vars: TVars) => Promise<unknown>, success: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.unanswered });
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
      toast.success(success);
    },
    onError: (error) => toast.error(error.message),
  });
}

export const useAnswerQuestion = () =>
  useResolve(
    ({ id, answer }: { id: string; answer: string }) =>
      api(`/insights/unanswered/${id}/answer`, { method: "POST", body: { answer } }),
    "Respuesta añadida como FAQ",
  );

export const useDismissQuestion = () =>
  useResolve(
    (id: string) => api(`/insights/unanswered/${id}/dismiss`, { method: "POST" }),
    "Pregunta descartada",
  );
