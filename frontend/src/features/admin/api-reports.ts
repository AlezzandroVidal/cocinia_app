import { useQuery } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";
import { periodQuery, type Period } from "@/lib/periods";

export type SalesReport = Schemas["SalesReport"];
export type ReportDays = 1 | 7 | 30;

/** Últimos N días o un periodo exacto del calendario. */
export function useSalesReport(range: ReportDays | Period) {
  const query = typeof range === "number" ? `days=${range}` : periodQuery(range);
  return useQuery({
    queryKey: ["reports", "sales", query],
    queryFn: () => api<SalesReport>(`/reports/sales?${query}`),
    placeholderData: (previous) => previous,
  });
}
