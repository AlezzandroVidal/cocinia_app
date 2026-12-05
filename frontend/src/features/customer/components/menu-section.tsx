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

const DONE_MS = 1200;

interface MenuSectionProps {
  menu: PublicCategory[];
  adding: boolean;
  onAdd: (item: MenuItem, quantity: number, notes: string | null) => Promise<unknown>;
}

export function MenuSection({ menu, adding, onAdd }: MenuSectionProps) {
  const [category, setCategory] = useState(ALL);
  const [avoid, setAvoid] = useState<Allergen[]>([]);
  const [selected, setSelected] = useState<MenuItem | null>(null);
  // Último plato añadido: su botón + suelta el fuego
  const [added, setAdded] = useState({ id: "", count: 0 });
  const categories = menu
    .filter((c) => c.id)
    .map((c) => ({ id: c.id!, name: c.name, sort_order: 0 }));
  const items = filterMenu(
    menu.flatMap((c) => c.items),
    category,
    avoid,
    ALL,
  );

  const add = (item: MenuItem, quantity: number, notes: string | null) =>
    onAdd(item, quantity, notes).then(() => {
      const count = added.count + 1;
      setAdded({ id: item.id, count });
      // El ✓ dura un momento; si se añade otro plato antes, manda el nuevo
      setTimeout(
        () => setAdded((last) => (last.count === count ? { ...last, id: "" } : last)),
        DONE_MS,
      );
    });

  return (
    <section id="carta" className="flex scroll-mt-4 flex-col gap-3" aria-label="Carta">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold text-ink">Nuestra carta</h2>
        <AllergenFilter value={avoid} onChange={setAvoid} />
      </div>
      <CategoryChips tiles categories={categories} value={category} onChange={setCategory} />
      {items.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <SearchX className="size-4" />
          No hay platos con esos filtros.
        </p>
      ) : (
        <div className="mt-1 grid gap-3 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {items.map((item) => (
            <DishCard
              key={item.id}
              item={item}
              burst={added.id === item.id ? added.count : 0}
              onSelect={() => setSelected(item)}
              onQuickAdd={() => void add(item, 1, null).catch(() => {})}
            />
          ))}
        </div>
      )}
      {selected && (
        <DishSheet
          key={selected.id}
          item={selected}
          adding={adding}
          onClose={() => setSelected(null)}
          onAdd={(quantity, notes) => add(selected, quantity, notes).then(() => setSelected(null))}
        />
      )}
    </section>
  );
}
