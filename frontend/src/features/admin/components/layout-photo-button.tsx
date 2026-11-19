import { Camera, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePreviewLayout } from "@/features/admin/api-operator";
import type { ProposedTable } from "@/features/admin/lib/layout-proposals";

export function LayoutPhotoButton({ onPropose }: { onPropose: (tables: ProposedTable[]) => void }) {
  const preview = usePreviewLayout();

  return (
    <Button asChild variant="soft" disabled={preview.isPending}>
      <label className="cursor-pointer">
        {preview.isPending ? <LoaderCircle className="animate-spin" /> : <Camera />}
        {preview.isPending ? "Leyendo el salón…" : "Desde foto"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={preview.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) preview.mutate(file, { onSuccess: (data) => onPropose(data.tables) });
          }}
        />
      </label>
    </Button>
  );
}
