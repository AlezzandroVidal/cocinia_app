import { LoaderCircle, Minus, Plus } from "lucide-react";
import { useState } from "react";

import { BottomSheet } from "@/components/feedback/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ALLERGEN_LABEL, type Allergen } from "@/lib/allergens";
import type { MenuItem } from "@/lib/resources/menu";
import { formatPrice } from "@/lib/utils";

const MAX_QUANTITY = 20;

interface DishSheetProps {
  item: MenuItem;
  adding: boolean;
  onAdd: (quantity: number, notes: string | null) => void;
  onClose: () => void;
}

export function DishSheet({ item, adding, onAdd, onClose }: DishSheetProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const allergens = item.allergens.map((a) => ALLERGEN_LABEL[a as Allergen] ?? a);

  return (
    <BottomSheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={item.name}
      description={item.description}
      footer={
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-full border p-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-10"
              aria-label="Quitar uno"
              disabled={quantity <= 1}
              onClick={() => setQuantity(quantity - 1)}
            >
              <Minus />
            </Button>
            <span className="w-6 text-center font-bold" aria-live="polite">
              {quantity}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="size-10"
              aria-label="Agregar uno"
              disabled={quantity >= MAX_QUANTITY}
              onClick={() => setQuantity(quantity + 1)}
            >
              <Plus />
            </Button>
          </div>
          <Button
            size="lg"
            className="flex-1"
            disabled={adding}
            onClick={() => onAdd(quantity, notes.trim() || null)}
          >
            {adding && <LoaderCircle className="animate-spin" />}
            Añadir · {formatPrice(item.price * quantity)}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {item.image_url && (
          <img
            src={item.image_url}
            alt=""
            className="aspect-video w-full rounded-lg object-cover"
          />
        )}
        {item.ingredients.length > 0 && (
          <p className="text-sm">
            <span className="font-semibold text-ink">Ingredientes:</span>{" "}
            {item.ingredients.join(", ")}
          </p>
        )}
        <p className="text-sm">
          <span className="font-semibold text-ink">Alérgenos:</span>{" "}
          {allergens.length ? allergens.join(", ") : "ninguno registrado"}
        </p>
        <Textarea
          placeholder="Nota para cocina (ej. sin cebolla)"
          maxLength={200}
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          aria-label="Nota para cocina"
        />
      </div>
    </BottomSheet>
  );
}
