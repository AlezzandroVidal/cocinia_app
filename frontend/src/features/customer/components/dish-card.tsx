import { Plus, Soup } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ALLERGEN_LABEL, type Allergen } from "@/lib/allergens";
import type { MenuItem } from "@/lib/resources/menu";
import { cn, formatPrice } from "@/lib/utils";

export function DishCard({ item, onSelect }: { item: MenuItem; onSelect: () => void }) {
  return (
    <button
      onClick={onSelect}
      disabled={!item.is_available}
      aria-label={`${item.name}, ${formatPrice(item.price)}`}
      className={cn(
        "flex w-full items-center gap-4 rounded-lg border bg-card p-3 text-left shadow-card transition-transform duration-150 ease-out-strong active:scale-[0.98]",
        !item.is_available && "opacity-60",
      )}
    >
      <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-md bg-primary-50 text-primary-600">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <Soup className="size-7" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-bold text-ink">{item.name}</div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
        <div className="mt-1 flex flex-wrap gap-1">
          {item.allergens.map((a) => (
            <Badge key={a} variant="outline" className="rounded-full text-[0.6875rem]">
              {ALLERGEN_LABEL[a as Allergen] ?? a}
            </Badge>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className="font-extrabold text-ink">{formatPrice(item.price)}</span>
        {item.is_available ? (
          <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground">
            <Plus className="size-4" />
          </span>
        ) : (
          <span className="text-xs font-semibold text-muted-foreground">Agotado</span>
        )}
      </div>
    </button>
  );
}
