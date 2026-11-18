import type { Allergen } from "@/lib/allergens";
import type { MenuItem } from "@/lib/resources/menu";

export function filterMenu(
  items: MenuItem[],
  category: string,
  avoid: Allergen[],
  all: string,
): MenuItem[] {
  return items.filter(
    (item) =>
      (category === all || item.category_id === category) &&
      !item.allergens.some((allergen) => avoid.includes(allergen as Allergen)),
  );
}
