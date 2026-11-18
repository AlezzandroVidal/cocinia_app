import { Pencil, Plus, X } from "lucide-react";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useDeleteCategory } from "@/features/admin/api";
import { CategoryDialog } from "@/features/admin/components/category-dialog";
import type { Category } from "@/lib/resources/menu";

export function CategoryBar({ categories }: { categories: Category[] }) {
  const remove = useDeleteCategory();
  return (
    <Card className="flex flex-wrap items-center gap-2 p-4">
      <span className="mr-2 font-bold text-ink">Categorías</span>
      {categories.map((category) => (
        <div key={category.id} className="flex items-center rounded-full border bg-card pl-4">
          <span className="text-sm font-medium">{category.name}</span>
          <CategoryDialog
            category={category}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Editar ${category.name}`}
              >
                <Pencil />
              </Button>
            }
          />
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Eliminar ${category.name}`}
              >
                <X />
              </Button>
            }
            title={`¿Eliminar ${category.name}?`}
            description="Sus platos quedarán sin categoría; no se borran."
            confirmLabel="Eliminar"
            onConfirm={() => remove.mutate(category.id)}
          />
        </div>
      ))}
      <CategoryDialog
        trigger={
          <Button variant="soft" className="min-h-10">
            <Plus />
            Categoría
          </Button>
        }
      />
    </Card>
  );
}
