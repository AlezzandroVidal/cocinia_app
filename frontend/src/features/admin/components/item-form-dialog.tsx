import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";

import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useSaveItem } from "@/features/admin/api";
import { ItemFormFields } from "@/features/admin/components/item-form-fields";
import { itemSchema, toPayload, toValues, type ItemValues } from "@/features/admin/lib/item-form";
import type { Category, MenuItem } from "@/lib/resources/menu";

interface ItemFormDialogProps {
  item?: MenuItem;
  categories: Category[];
  trigger: ReactNode;
}

export function ItemFormDialog({ item, categories, trigger }: ItemFormDialogProps) {
  const [open, setOpen] = useState(false);
  const save = useSaveItem();
  const form = useForm<ItemValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: toValues(item),
  });

  const onSubmit = (values: ItemValues) =>
    save.mutate(toPayload(values, item?.id), { onSuccess: () => setOpen(false) });

  return (
    <SidePanel
      wide
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) form.reset(toValues(item));
      }}
      trigger={trigger}
      title={item ? `Editar ${item.name}` : "Nuevo plato"}
      description="El agente usa estos datos para responder sobre la carta y las alergias."
      footer={
        <Button type="submit" form="item-form" size="lg" disabled={save.isPending}>
          Guardar plato
        </Button>
      }
    >
      <Form {...form}>
        <form
          id="item-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          noValidate
        >
          <ItemFormFields form={form} categories={categories} />
        </form>
      </Form>
    </SidePanel>
  );
}
