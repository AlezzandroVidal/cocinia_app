import { Camera, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import { usePreviewImport, useSaveImport, type ImportedItem } from "@/features/admin/api-operator";
import { ImportPreview } from "@/features/admin/components/import-preview";

export function ImportMenuPanel() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ImportedItem[]>([]);
  const preview = usePreviewImport();
  const save = useSaveImport();
  const valid = items.filter((i) => i.name.trim() && i.price >= 0);

  const reset = (next: boolean) => {
    setOpen(next);
    if (!next) setItems([]);
  };

  return (
    <SidePanel
      wide
      open={open}
      onOpenChange={reset}
      title="Importar carta desde foto"
      description="La IA lee la foto y tú corriges antes de guardar. No se guarda nada sin tu revisión."
      trigger={
        <Button variant="soft" className="min-h-11">
          <Camera />
          Desde foto
        </Button>
      }
      footer={
        items.length > 0 && (
          <Button
            size="lg"
            disabled={save.isPending || valid.length === 0}
            onClick={() =>
              save.mutate(valid, {
                onSuccess: (result) => {
                  toast.success(`${result.created} platos creados`, {
                    description: result.skipped.length
                      ? `Ya existían: ${result.skipped.join(", ")}`
                      : undefined,
                  });
                  reset(false);
                },
              })
            }
          >
            Guardar {valid.length} platos
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <Button asChild variant="outline" disabled={preview.isPending}>
          <label className="cursor-pointer">
            {preview.isPending ? <LoaderCircle className="animate-spin" /> : <Camera />}
            {preview.isPending
              ? "Leyendo la carta…"
              : items.length
                ? "Usar otra foto"
                : "Elegir foto de la carta"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) preview.mutate(file, { onSuccess: (data) => setItems(data.items) });
              }}
            />
          </label>
        </Button>
        {items.length > 0 && <ImportPreview items={items} onChange={setItems} />}
      </div>
    </SidePanel>
  );
}
