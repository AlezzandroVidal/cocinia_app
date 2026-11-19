import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";
import { getSupabase } from "@/lib/supabase";
import { queryKeys } from "@/lib/query-keys";
import type { Category, MenuItem } from "@/lib/resources/menu";
import type { Table } from "@/lib/resources/tables";

export type ItemInput = Schemas["ItemIn"];
export type CategoryInput = Schemas["CategoryIn"];

function useApiMutation<TVars, TResult>(
  mutationFn: (vars: TVars) => Promise<TResult>,
  invalidate: QueryKey,
  success?: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invalidate });
      if (success) toast.success(success);
    },
    onError: (error) => toast.error(error.message),
  });
}

export const useCreateTables = () =>
  useApiMutation(
    (body: { count: number; seats: number }) => api<Table[]>("/tables", { method: "POST", body }),
    queryKeys.tables,
    "Mesas creadas",
  );

export const useUpdateTable = () =>
  useApiMutation(
    ({ id, ...body }: { id: string; seats?: number; is_active?: boolean }) =>
      api<Table>(`/tables/${id}`, { method: "PATCH", body }),
    queryKeys.tables,
  );

export type TableLayout = Schemas["TableLayout"];

export const useSaveLayout = () =>
  useApiMutation(
    (tables: TableLayout[]) => api<Table[]>("/tables/layout", { method: "PUT", body: { tables } }),
    queryKeys.tables,
    "Plano guardado",
  );

export const useRegenerateQr = () =>
  useApiMutation(
    (id: string) => api<Table>(`/tables/${id}/regenerate-qr`, { method: "POST" }),
    queryKeys.tables,
    "QR regenerado: imprime el nuevo",
  );

export const useSaveCategory = () =>
  useApiMutation(
    ({ id, ...body }: CategoryInput & { id?: string }) =>
      id
        ? api<Category>(`/menu/categories/${id}`, { method: "PATCH", body })
        : api<Category>("/menu/categories", { method: "POST", body }),
    queryKeys.categories,
    "Categoría guardada",
  );

export const useDeleteCategory = () =>
  useApiMutation(
    (id: string) => api<void>(`/menu/categories/${id}`, { method: "DELETE" }),
    ["menu"],
    "Categoría eliminada",
  );

export const useSaveItem = () =>
  useApiMutation(
    ({ id, ...body }: ItemInput & { id?: string }) =>
      id
        ? api<MenuItem>(`/menu/items/${id}`, { method: "PATCH", body })
        : api<MenuItem>("/menu/items", { method: "POST", body }),
    queryKeys.items,
    "Plato guardado",
  );

export const useSetAvailability = () =>
  useApiMutation(
    ({ id, available }: { id: string; available: boolean }) =>
      api<MenuItem>(`/menu/items/${id}/availability`, { method: "PATCH", body: { available } }),
    queryKeys.items,
  );

export const useDeleteItem = () =>
  useApiMutation(
    (id: string) => api<void>(`/menu/items/${id}`, { method: "DELETE" }),
    queryKeys.items,
    "Plato eliminado",
  );

export async function uploadMenuImage(file: File, restaurantId: string) {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${restaurantId}/${crypto.randomUUID()}.${extension}`;
  const bucket = getSupabase().storage.from("menu-images");
  const { error } = await bucket.upload(path, file, { contentType: file.type });
  if (error) throw new Error("No se pudo subir la imagen");
  return bucket.getPublicUrl(path).data.publicUrl;
}

const RESTAURANT_COLUMNS =
  "id, name, slug, city, opening_hours, tax_rate, service_rate, latitude, longitude";

export function useRestaurant(restaurantId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.restaurant,
    enabled: Boolean(restaurantId),
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from("restaurants")
        .select(RESTAURANT_COLUMNS)
        .eq("id", restaurantId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export type Restaurant = NonNullable<ReturnType<typeof useRestaurant>["data"]>;
export type RestaurantUpdate = Partial<Omit<Restaurant, "id" | "slug">>;

export const useUpdateRestaurant = (restaurantId: string) =>
  useApiMutation(
    async (changes: RestaurantUpdate) => {
      const { error } = await getSupabase()
        .from("restaurants")
        .update(changes)
        .eq("id", restaurantId);
      if (error) throw new Error("No se pudieron guardar los ajustes");
    },
    queryKeys.restaurant,
    "Ajustes guardados",
  );
