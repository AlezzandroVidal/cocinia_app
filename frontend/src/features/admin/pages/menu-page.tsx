import { BookOpen, Pencil, Plus, Soup, Trash2 } from "lucide-react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useDeleteItem, useSetAvailability } from "@/features/admin/api";
import { CategoryBar } from "@/features/admin/components/category-bar";
import { ImportMenuPanel } from "@/features/admin/components/import-menu-panel";
import { ItemFormDialog } from "@/features/admin/components/item-form-dialog";
import { ALLERGEN_LABEL, type Allergen } from "@/lib/allergens";
import { useCategories, useMenuItems } from "@/lib/resources/menu";
import { formatPrice } from "@/lib/utils";

export function MenuPage() {
  const categories = useCategories();
  const items = useMenuItems();
  const availability = useSetAvailability();
  const remove = useDeleteItem();
  const categoryName = new Map((categories.data ?? []).map((c) => [c.id, c.name]));
  const newItem = (
    <ItemFormDialog
      categories={categories.data ?? []}
      trigger={
        <Button className="min-h-11">
          <Plus />
          Nuevo plato
        </Button>
      }
    />
  );

  if (items.isError || categories.isError) {
    return (
      <ErrorState
        onRetry={() => {
          items.refetch();
          categories.refetch();
        }}
      />
    );
  }
  if (items.isPending || categories.isPending) return <CardGridSkeleton />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Carta"
        description="Lo que ves aquí es lo que el agente usa para responder."
        actions={
          <>
            <ImportMenuPanel />
            {newItem}
          </>
        }
      />
      <CategoryBar categories={categories.data} />
      {items.data.length === 0 ? (
        <EmptyState icon={BookOpen} title="La carta está vacía" action={newItem} />
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {items.data.map((item) => (
            <Card key={item.id} className="flex items-center gap-4 p-4">
              <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-primary-50 text-primary-600">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                ) : (
                  <Soup className="size-6" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold text-ink">{item.name}</div>
                <div className="text-sm text-muted-foreground">
                  {categoryName.get(item.category_id ?? "") ?? "Sin categoría"} ·{" "}
                  {formatPrice(item.price)}
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {item.allergens.map((a) => (
                    <Badge key={a} variant="outline" className="rounded-full">
                      {ALLERGEN_LABEL[a as Allergen] ?? a}
                    </Badge>
                  ))}
                </div>
              </div>
              <Switch
                checked={item.is_available}
                aria-label={`${item.name} disponible`}
                onCheckedChange={(available) => availability.mutate({ id: item.id, available })}
              />
              <ItemFormDialog
                item={item}
                categories={categories.data}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    aria-label={`Editar ${item.name}`}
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
                    className="size-11 hover:text-danger"
                    aria-label={`Eliminar ${item.name}`}
                  >
                    <Trash2 />
                  </Button>
                }
                title={`¿Eliminar ${item.name}?`}
                description="Si ya tiene pedidos no se podrá borrar: márcalo como no disponible."
                confirmLabel="Eliminar"
                onConfirm={() => remove.mutate(item.id)}
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
