import { useState, type ReactNode } from "react";

import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSaveCategory } from "@/features/admin/api";
import type { Category } from "@/lib/resources/menu";

export function CategoryDialog({ category, trigger }: { category?: Category; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(category?.name ?? "");
  const [order, setOrder] = useState(category?.sort_order ?? 0);
  const save = useSaveCategory();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    save.mutate(
      { id: category?.id, name: name.trim(), sort_order: order },
      { onSuccess: () => setOpen(false) },
    );
  };

  return (
    <SidePanel
      open={open}
      onOpenChange={setOpen}
      trigger={trigger}
      title={category ? "Editar categoría" : "Nueva categoría"}
      footer={
        <Button
          type="submit"
          form="category-form"
          size="lg"
          disabled={!name.trim() || save.isPending}
        >
          Guardar
        </Button>
      }
    >
      <form id="category-form" onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="category-name">Nombre</Label>
          <Input
            id="category-name"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="category-order">Orden en la carta</Label>
          <Input
            id="category-order"
            type="number"
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
          />
        </div>
      </form>
    </SidePanel>
  );
}
