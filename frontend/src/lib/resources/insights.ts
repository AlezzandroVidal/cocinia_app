import { useQuery } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";

export type InsightsSummary = Schemas["InsightsSummary"];
export type ModelOverview = Schemas["ModelOverview"];
export type FineTunedCard = Schemas["FineTunedCard"];

export const useInsightsSummary = (days: number) =>
  useQuery({
    queryKey: ["insights", "summary", days],
    queryFn: () => api<InsightsSummary>(`/insights/summary?days=${days}`),
  });

export const useModelOverview = () =>
  useQuery({
    queryKey: ["insights", "model"],
    queryFn: () => api<ModelOverview>("/insights/model"),
    staleTime: Infinity,
  });
