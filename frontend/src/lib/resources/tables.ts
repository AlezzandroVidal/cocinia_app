import { useQuery } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export type Table = Schemas["TableOut"];

export function useTables() {
  return useQuery({ queryKey: queryKeys.tables, queryFn: () => api<Table[]>("/tables") });
}

export type Floor = Schemas["FloorOut"];

// Misma clave base que las mesas: guardar el plano o crear mesas refresca ambas vistas
export function useFloor() {
  return useQuery({
    queryKey: [...queryKeys.tables, "floor"],
    queryFn: () => api<Floor>("/tables/floor"),
  });
}
