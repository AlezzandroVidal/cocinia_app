import { ALL_ICON, categoryIcon } from "@/features/waiter/lib/category-icon";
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
    <div className="flex gap-3 overflow-x-auto pb-1" role="tablist" aria-label="Categorías">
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
              "flex min-h-11 shrink-0 items-center gap-2 rounded-md border bg-card px-4 text-sm font-semibold text-muted-foreground transition-[transform,border-color,background-color] duration-200 ease-out-strong active:scale-[0.97]",
              selected && "border-primary bg-primary-50 text-primary-600",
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
