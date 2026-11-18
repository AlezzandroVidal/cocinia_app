import type { Schemas } from "@/lib/api";

export type Allergen = NonNullable<Schemas["ItemIn"]["allergens"]>[number];

// Mismo vocabulario cerrado que docs/04-agente.md y el backend
export const ALLERGEN_LABEL: Record<Allergen, string> = {
  gluten: "Gluten",
  crustaceos: "Crustáceos",
  huevo: "Huevo",
  pescado: "Pescado",
  mani: "Maní",
  soya: "Soya",
  lacteos: "Lácteos",
  frutos_secos: "Frutos secos",
  apio: "Apio",
  mostaza: "Mostaza",
  sesamo: "Sésamo",
  sulfitos: "Sulfitos",
  moluscos: "Moluscos",
  altramuces: "Altramuces",
};

export const ALLERGENS = Object.keys(ALLERGEN_LABEL) as Allergen[];
