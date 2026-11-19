import { useQuery } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";

export type SalesReport = Schemas["SalesReport"];
export type ReportDays = 1 | 7 | 30;

export function useSalesReport(days: ReportDays) {
  return useQuery({
    queryKey: ["reports", "sales", days],
    queryFn: () => api<SalesReport>(`/reports/sales?days=${days}`),
  });
}
