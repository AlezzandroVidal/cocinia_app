import { SearchX } from "lucide-react";
import { useState } from "react";

import { ALL, CategoryChips } from "@/components/menu/category-chips";
import { AllergenFilter } from "@/features/customer/components/allergen-filter";
import { DishCard } from "@/features/customer/components/dish-card";
import { DishSheet } from "@/features/customer/components/dish-sheet";
import type { PublicCategory } from "@/features/customer/api";
import { filterMenu } from "@/features/customer/lib/menu-filter";
import type { Allergen } from "@/lib/allergens";
import type { MenuItem } from "@/lib/resources/menu";

interface MenuSectionProps {
  menu: PublicCategory[];
  adding: boolean;
  onAdd: (item: MenuItem, quantity: number, notes: string | null) => Promise<unknown>;
}

export function MenuSection({ menu, adding, onAdd }: MenuSectionProps) {
  const [category, setCategory] = useState(ALL);
  const [avoid, setAvoid] = useState<Allergen[]>([]);
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const categories = menu
    .filter((c) => c.id)
    .map((c) => ({ id: c.id!, name: c.name, sort_order: 0 }));
  const items = filterMenu(
    menu.flatMap((c) => c.items),
    category,
    avoid,
    ALL,
  );

  return (
    <section id="carta" className="flex scroll-mt-4 flex-col gap-4" aria-label="Carta">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <CategoryChips categories={categories} value={category} onChange={setCategory} />
        </div>
        <AllergenFilter value={avoid} onChange={setAvoid} />
      </div>
      {items.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <SearchX className="size-4" />
          No hay platos con esos filtros.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {items.map((item) => (
            <DishCard key={item.id} item={item} onSelect={() => setSelected(item)} />
          ))}
        </div>
      )}
      {selected && (
        <DishSheet
          key={selected.id}
          item={selected}
          adding={adding}
          onClose={() => setSelected(null)}
          onAdd={(quantity, notes) =>
            onAdd(selected, quantity, notes).then(() => setSelected(null))
          }
        />
      )}
    </section>
  );
}
