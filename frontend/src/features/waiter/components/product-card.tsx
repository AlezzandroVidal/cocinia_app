import { Plus, Soup } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/lib/utils";

interface ProductCardProps {
  name: string;
  price: number;
  onAdd: () => void;
}

export function ProductCard({ name, price, onAdd }: ProductCardProps) {
  return (
    <Card className="flex flex-col items-center gap-3 p-4 text-center">
      <div className="grid size-20 place-items-center rounded-full bg-primary-50 text-primary-600">
        <Soup className="size-8" />
      </div>
      <div className="min-h-10 text-sm font-medium text-ink">{name}</div>
      <div className="font-bold text-ink">{formatPrice(price)}</div>
      <Button size="sm" className="w-full" onClick={onAdd}>
        <Plus />
        Añadir
      </Button>
    </Card>
  );
}
