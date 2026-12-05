import type { UseFormReturn } from "react-hook-form";

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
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
import { AllergenPicker } from "@/components/menu/allergen-picker";
import { ImageField } from "@/features/admin/components/image-field";
import { NO_CATEGORY, type ItemValues } from "@/features/admin/lib/item-form";
import type { Category } from "@/lib/resources/menu";

interface ItemFormFieldsProps {
  form: UseFormReturn<ItemValues>;
  categories: Category[];
}

export function ItemFormFields({ form, categories }: ItemFormFieldsProps) {
  const { control } = form;
  return (
    <>
      <FormField
        control={control}
        name="image_url"
        render={({ field }) => <ImageField value={field.value} onChange={field.onChange} />}
      />
      <FormField
        control={control}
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
          control={control}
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
          control={control}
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
        control={control}
        name="prep_minutes"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Tiempo de preparación (min)</FormLabel>
            <FormControl>
              <Input
                type="number"
                min={1}
                max={180}
                placeholder="Ej.: 15 · el asistente lo usa para estimar la espera"
                value={field.value ?? ""}
                onChange={(e) =>
                  field.onChange(
                    Number.isNaN(e.target.valueAsNumber) ? null : e.target.valueAsNumber,
                  )
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Descripción</FormLabel>
            <FormControl>
              <Textarea rows={3} {...field} />
            </FormControl>
          </FormItem>
        )}
      />
      <FormField
        control={control}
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
        control={control}
        name="allergens"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Alérgenos</FormLabel>
            <AllergenPicker value={field.value} onChange={field.onChange} />
          </FormItem>
        )}
      />
      <FormField
        control={control}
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
    </>
  );
}
