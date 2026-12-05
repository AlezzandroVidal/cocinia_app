import { Clock, Soup } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { QuickAddButton } from "@/features/customer/components/quick-add-button";
import { ALLERGEN_LABEL, type Allergen } from "@/lib/allergens";
import type { MenuItem } from "@/lib/resources/menu";
import { cn, formatPrice } from "@/lib/utils";

interface DishCardProps {
  item: MenuItem;
  burst: number;
  onSelect: () => void;
  onQuickAdd: () => void;
}

// Tocar la tarjeta abre el detalle (cantidad y nota); el + añade uno al instante
export function DishCard({ item, burst, onSelect, onQuickAdd }: DishCardProps) {
  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center gap-4 rounded-lg border bg-card p-3 transition-transform duration-150 ease-out-strong has-[button.dish-open:active]:scale-[0.98]",
        !item.is_available && "opacity-60",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        disabled={!item.is_available}
        aria-label={`${item.name}, ${formatPrice(item.price)}`}
        className="dish-open absolute inset-0 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />
      <div className="pointer-events-none grid size-20 shrink-0 place-items-center overflow-hidden rounded-md bg-muted text-muted-foreground">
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
      <div className="pointer-events-none min-w-0 flex-1">
        <div className="font-bold text-ink">{item.name}</div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {item.prep_minutes && (
            <span className="mr-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <Clock className="size-3.5" />~{item.prep_minutes} min
            </span>
          )}
          {item.allergens.map((a) => (
            <Badge key={a} variant="outline" className="rounded-full text-[0.6875rem]">
              {ALLERGEN_LABEL[a as Allergen] ?? a}
            </Badge>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className="pointer-events-none font-extrabold text-ink">
          {formatPrice(item.price)}
        </span>
        {item.is_available ? (
          <QuickAddButton name={item.name} burst={burst} onAdd={onQuickAdd} />
        ) : (
          <span className="text-xs font-semibold text-muted-foreground">Agotado</span>
        )}
      </div>
    </div>
  );
}
