import {
  CupSoda,
  IceCreamCone,
  LayoutGrid,
  Salad,
  Soup,
  Utensils,
  type LucideIcon,
} from "lucide-react";

const BY_KEYWORD: [RegExp, LucideIcon][] = [
  [/entrada|piqueo/i, Salad],
  [/fondo|plato|principal/i, Soup],
  [/postre|dulce/i, IceCreamCone],
  [/bebida|trago|jugo/i, CupSoda],
];

export const ALL_ICON = LayoutGrid;

export function categoryIcon(name: string): LucideIcon {
  return BY_KEYWORD.find(([pattern]) => pattern.test(name))?.[1] ?? Utensils;
}
