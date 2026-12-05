import { ALL_ICON, categoryIcon } from "@/lib/category-icon";
import type { Category } from "@/lib/resources/menu";
import { cn } from "@/lib/utils";

export const ALL = "all";

interface CategoryChipsProps {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  /** Mosaicos con ícono arriba, en una sola fila que se desliza */
  tiles?: boolean;
}

export function CategoryChips({ categories, value, onChange, tiles }: CategoryChipsProps) {
  const options = [{ id: ALL, name: "Todo" }, ...categories];
  return (
    <div
      role="tablist"
      aria-label="Categorías"
      className={cn(
        "scrollbar-none flex max-w-full overflow-x-auto",
        tiles ? "snap-x gap-2 pb-1" : "w-fit gap-1 rounded-full border bg-muted p-1",
      )}
    >
      {options.map((category) => {
        const Icon = category.id === ALL ? ALL_ICON : categoryIcon(category.name);
        const selected = value === category.id;
        return (
          <button
            key={category.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(category.id)}
            className={cn(
              "shrink-0 font-semibold text-muted-foreground transition-[transform,background-color,color] duration-200 ease-out-strong hover:text-ink active:scale-[0.97]",
              tiles
                ? "flex min-h-16 min-w-18 snap-start flex-col items-center justify-center gap-1 rounded-lg border bg-card px-3 py-2 text-xs whitespace-nowrap"
                : "flex min-h-10 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap",
              selected &&
                "border-primary bg-primary text-primary-foreground shadow-card hover:text-primary-foreground",
            )}
          >
            <Icon className={tiles ? "size-5" : "size-4"} />
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
