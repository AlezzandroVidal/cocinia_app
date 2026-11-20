import { ALL_ICON, categoryIcon } from "@/lib/category-icon";
import type { Category } from "@/lib/resources/menu";
import { cn } from "@/lib/utils";

export const ALL = "all";

interface CategoryChipsProps {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
}

export function CategoryChips({ categories, value, onChange }: CategoryChipsProps) {
  const options = [{ id: ALL, name: "Todo" }, ...categories];
  return (
    <div
      role="tablist"
      aria-label="Categorías"
      className="scrollbar-none flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border bg-muted p-1"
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
              "flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold text-muted-foreground transition-[transform,background-color,color] duration-200 ease-out-strong hover:text-ink active:scale-[0.97]",
              selected &&
                "bg-primary text-primary-foreground shadow-card hover:text-primary-foreground",
            )}
          >
            <Icon className="size-4" />
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
