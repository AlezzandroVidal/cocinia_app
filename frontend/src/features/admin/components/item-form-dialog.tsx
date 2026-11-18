import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useSaveItem } from "@/features/admin/api";
import { AllergenPicker } from "@/features/admin/components/allergen-picker";
import { ImageField } from "@/features/admin/components/image-field";
import { ALLERGENS } from "@/lib/allergens";
import type { Category, MenuItem } from "@/lib/resources/menu";

const NO_CATEGORY = "none";

const schema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre").max(80),
  category_id: z.string(),
  price: z.number({ error: "Escribe el precio" }).min(0, "No puede ser negativo"),
  description: z.string().max(500),
  ingredients: z.string(),
  allergens: z.array(z.enum(ALLERGENS)),
  image_url: z.string().nullable(),
  is_available: z.boolean(),
});

type ItemValues = z.infer<typeof schema>;

function toValues(item?: MenuItem): ItemValues {
  return {
    name: item?.name ?? "",
    category_id: item?.category_id ?? NO_CATEGORY,
    price: item?.price ?? 0,
    description: item?.description ?? "",
    ingredients: item?.ingredients.join(", ") ?? "",
    allergens: (item?.allergens ?? []) as ItemValues["allergens"],
    image_url: item?.image_url ?? null,
    is_available: item?.is_available ?? true,
  };
}

interface ItemFormDialogProps {
  item?: MenuItem;
  categories: Category[];
  trigger: ReactNode;
}

export function ItemFormDialog({ item, categories, trigger }: ItemFormDialogProps) {
  const [open, setOpen] = useState(false);
  const save = useSaveItem();
  const form = useForm<ItemValues>({
    resolver: zodResolver(schema),
    defaultValues: toValues(item),
  });

  const onSubmit = (values: ItemValues) => {
    const body = {
      ...values,
      id: item?.id,
      category_id: values.category_id === NO_CATEGORY ? null : values.category_id,
      ingredients: values.ingredients
        .split(",")
        .map((i) => i.trim())
        .filter(Boolean),
    };
    save.mutate(body, { onSuccess: () => setOpen(false) });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) form.reset(toValues(item));
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? `Editar ${item.name}` : "Nuevo plato"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
            <FormField
              control={form.control}
              name="image_url"
              render={({ field }) => <ImageField value={field.value} onChange={field.onChange} />}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Precio (S/)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.10"
                        min={0}
                        value={field.value}
                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="category_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoría</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NO_CATEGORY}>Sin categoría</SelectItem>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="ingredients"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ingredientes (separados por coma)</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="allergens"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Alérgenos</FormLabel>
                  <AllergenPicker value={field.value} onChange={field.onChange} />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="is_available"
              render={({ field }) => (
                <FormItem className="flex items-center gap-3">
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel>Disponible</FormLabel>
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" size="lg" disabled={save.isPending}>
                Guardar plato
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
