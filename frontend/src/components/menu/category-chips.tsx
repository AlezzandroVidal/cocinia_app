import { ALL_ICON, categoryIcon } from "@/lib/category-icon";
import type { Category } from "@/lib/resources/menu";
import { cn } from "@/lib/utils";

export const ALL = "all";

interface CategoryChipsProps {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  /** Mosaicos con ícono arriba: todas las categorías a la vista, sin deslizar */
  tiles?: boolean;
}

export function CategoryChips({ categories, value, onChange, tiles }: CategoryChipsProps) {
  const options = [{ id: ALL, name: "Todo" }, ...categories];
  return (
    <div
      role="tablist"
      aria-label="Categorías"
      className={cn(
        tiles
          ? "grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2"
          : "scrollbar-none flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border bg-muted p-1",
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
                ? "flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border bg-card px-1 py-2 text-center text-xs leading-tight"
                : "flex min-h-10 items-center gap-2 rounded-full px-4 text-sm",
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
