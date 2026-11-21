import { Plus, Soup } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ChatDish } from "@/lib/agent/chat-state";
import { formatPrice } from "@/lib/utils";

interface DishStripProps {
  dishes: ChatDish[];
  onAdd?: (dish: ChatDish) => void;
}

// Lista vertical a todo el ancho: una tira horizontal se desbordaba del chat en el celular
export function DishStrip({ dishes, onAdd }: DishStripProps) {
  return (
    <ul className="flex w-full max-w-md flex-col gap-2" aria-label="Platos sugeridos">
      {dishes.map((dish) => (
        <li key={dish.id} className="flex items-center gap-3 rounded-lg border bg-card p-2">
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-md bg-primary-50 text-primary-600">
            {dish.image_url ? (
              <img src={dish.image_url} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
              <Soup className="size-6" />
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="line-clamp-2 text-sm font-semibold text-ink">{dish.name}</span>
            <span className="text-sm font-bold text-primary-600">{formatPrice(dish.price)}</span>
          </div>
          {onAdd && (
            <Button
              size="icon"
              className="size-11 shrink-0"
              aria-label={`Añadir ${dish.name}`}
              onClick={() => onAdd(dish)}
            >
              <Plus />
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
