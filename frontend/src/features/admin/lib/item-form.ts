import { z } from "zod";

import { ALLERGENS } from "@/lib/allergens";
import type { MenuItem } from "@/lib/resources/menu";

export const NO_CATEGORY = "none";

export const itemSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre").max(80),
  category_id: z.string(),
  price: z.number({ error: "Escribe el precio" }).min(0, "No puede ser negativo"),
  description: z.string().max(500),
  ingredients: z.string(),
  allergens: z.array(z.enum(ALLERGENS)),
  image_url: z.string().nullable(),
  is_available: z.boolean(),
  prep_minutes: z.number().int().min(1, "Mínimo 1 minuto").max(180, "Máximo 180").nullable(),
});

export type ItemValues = z.infer<typeof itemSchema>;

export function toValues(item?: MenuItem): ItemValues {
  return {
    name: item?.name ?? "",
    category_id: item?.category_id ?? NO_CATEGORY,
    price: item?.price ?? 0,
    description: item?.description ?? "",
    ingredients: item?.ingredients.join(", ") ?? "",
    allergens: (item?.allergens ?? []) as ItemValues["allergens"],
    image_url: item?.image_url ?? null,
    is_available: item?.is_available ?? true,
    prep_minutes: item?.prep_minutes ?? null,
  };
}

export function toPayload(values: ItemValues, id?: string) {
  return {
    ...values,
    id,
    category_id: values.category_id === NO_CATEGORY ? null : values.category_id,
    ingredients: values.ingredients
      .split(",")
      .map((i) => i.trim())
      .filter(Boolean),
  };
}
