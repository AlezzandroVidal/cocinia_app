import { Plus, Soup } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ChatDish } from "@/lib/agent/chat-state";
import { formatPrice } from "@/lib/utils";

interface DishStripProps {
  dishes: ChatDish[];
  onAdd?: (dish: ChatDish) => void;
}

export function DishStrip({ dishes, onAdd }: DishStripProps) {
  return (
    <ul
      className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      aria-label="Platos sugeridos"
    >
      {dishes.map((dish) => (
        <li
          key={dish.id}
          className="flex w-36 shrink-0 flex-col gap-2 rounded-md border bg-card p-2"
        >
          <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-sm bg-primary-50 text-primary-600">
            {dish.image_url ? (
              <img src={dish.image_url} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
              <Soup className="size-6" />
            )}
          </div>
          <div className="line-clamp-2 min-h-10 text-sm font-semibold text-ink">{dish.name}</div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">{formatPrice(dish.price)}</span>
            {onAdd && (
              <Button
                size="icon"
                className="size-9"
                aria-label={`Añadir ${dish.name}`}
                onClick={() => onAdd(dish)}
              >
                <Plus />
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
