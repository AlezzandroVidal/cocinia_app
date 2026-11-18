import { useQuery } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export type Table = Schemas["TableOut"];

export function useTables() {
  return useQuery({ queryKey: queryKeys.tables, queryFn: () => api<Table[]>("/tables") });
}
