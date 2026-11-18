import { cn } from "@/lib/utils";

interface CategoryChipsProps {
  categories: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}

export function CategoryChips({ categories, value, onChange }: CategoryChipsProps) {
  return (
    <div className="flex flex-wrap gap-3">
      {categories.map((category) => (
        <button
          key={category.id}
          onClick={() => onChange(category.id)}
          className={cn(
            "h-11 rounded-md border bg-card px-5 text-sm font-semibold text-muted-foreground transition-[transform,border-color,background-color] duration-200 ease-out-strong active:scale-[0.97]",
            value === category.id && "border-primary bg-primary-50 text-primary-600",
          )}
        >
          {category.label}
        </button>
      ))}
    </div>
  );
}
