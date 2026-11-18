import { useQuery } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export type Category = Schemas["CategoryOut"];
export type MenuItem = Schemas["ItemOut"];

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api<Category[]>("/menu/categories"),
  });
}

export function useMenuItems() {
  return useQuery({ queryKey: queryKeys.items, queryFn: () => api<MenuItem[]>("/menu/items") });
}
