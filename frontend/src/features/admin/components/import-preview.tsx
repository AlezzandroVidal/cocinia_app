import { Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ImportedItem } from "@/features/admin/api-operator";
import { ALLERGEN_LABEL, type Allergen } from "@/lib/allergens";

interface ImportPreviewProps {
  items: ImportedItem[];
  onChange: (items: ImportedItem[]) => void;
}

export function ImportPreview({ items, onChange }: ImportPreviewProps) {
  const edit = (index: number, patch: Partial<ImportedItem>) =>
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  return (
    <ul className="flex flex-col gap-3" aria-label="Platos detectados">
      {items.map((item, index) => (
        <li key={index} className="flex flex-col gap-2 rounded-md border bg-card p-3">
          <div className="flex items-center gap-2">
            <Input
              aria-label={`Nombre del plato ${index + 1}`}
              value={item.name}
              onChange={(e) => edit(index, { name: e.target.value })}
            />
            <Button
              variant="ghost"
              size="icon"
              className="size-10 shrink-0 hover:text-danger"
              aria-label={`Quitar ${item.name}`}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
            >
              <Trash2 />
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input
              aria-label={`Categoría de ${item.name}`}
              placeholder="Categoría"
              value={item.category ?? ""}
              onChange={(e) => edit(index, { category: e.target.value })}
            />
            <Input
              aria-label={`Precio de ${item.name}`}
              type="number"
              step="0.10"
              min={0}
              value={item.price}
              onChange={(e) => edit(index, { price: e.target.valueAsNumber || 0 })}
            />
          </div>
          {(item.allergens ?? []).length > 0 && (
            <div className="flex flex-wrap gap-1">
              {(item.allergens ?? []).map((a) => (
                <Badge key={a} variant="outline" className="rounded-full">
                  {ALLERGEN_LABEL[a as Allergen] ?? a}
                </Badge>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
