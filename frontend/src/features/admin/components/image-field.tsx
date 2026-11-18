import { ImagePlus, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { uploadMenuImage } from "@/features/admin/api";
import { useRestaurantId } from "@/lib/auth/use-staff-profile";

const MAX_BYTES = 5 * 1024 * 1024;

interface ImageFieldProps {
  value: string | null | undefined;
  onChange: (url: string | null) => void;
}

export function ImageField({ value, onChange }: ImageFieldProps) {
  const restaurantId = useRestaurantId();
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file || !restaurantId) return;
    if (file.size > MAX_BYTES) return toast.error("La imagen supera 5 MB");
    setUploading(true);
    try {
      onChange(await uploadMenuImage(file, restaurantId));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-primary-50 text-primary-600">
        {value ? (
          <img src={value} alt="" className="size-full object-cover" />
        ) : (
          <ImagePlus className="size-7" />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="soft" disabled={uploading}>
          <label className="cursor-pointer">
            {uploading && <LoaderCircle className="animate-spin" />}
            {value ? "Cambiar imagen" : "Subir imagen"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </label>
        </Button>
        {value && (
          <Button type="button" variant="ghost" onClick={() => onChange(null)}>
            Quitar
          </Button>
        )}
      </div>
    </div>
  );
}
