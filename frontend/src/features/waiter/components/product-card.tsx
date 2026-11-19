import { Plus, Soup } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { MenuItem } from "@/lib/resources/menu";
import { cn, formatPrice } from "@/lib/utils";

interface ProductCardProps {
  item: MenuItem;
  onAdd: () => void;
  disabled?: boolean;
}

export function ProductCard({ item, onAdd, disabled }: ProductCardProps) {
  return (
    <Card
      className={cn(
        "flex flex-col items-center gap-3 p-4 text-center",
        !item.is_available && "opacity-60",
      )}
    >
      <div className="grid size-20 place-items-center overflow-hidden rounded-full bg-primary-50 text-primary-600">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <Soup className="size-8" />
        )}
      </div>
      <div className="min-h-10 text-sm font-medium text-ink">{item.name}</div>
      <div className="font-bold text-ink">{formatPrice(item.price)}</div>
      <Button
        className="min-h-11 w-full"
        onClick={onAdd}
        disabled={disabled || !item.is_available}
        aria-label={`Añadir ${item.name}`}
      >
        {item.is_available ? <Plus /> : null}
        {item.is_available ? "Añadir" : "Agotado"}
      </Button>
    </Card>
  );
}
