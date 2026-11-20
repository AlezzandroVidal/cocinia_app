import { ShieldCheck } from "lucide-react";

import { BottomSheet } from "@/components/feedback/bottom-sheet";
import { AllergenPicker } from "@/components/menu/allergen-picker";
import { Button } from "@/components/ui/button";
import type { Allergen } from "@/lib/allergens";

interface AllergenFilterProps {
  value: Allergen[];
  onChange: (value: Allergen[]) => void;
}

export function AllergenFilter({ value, onChange }: AllergenFilterProps) {
  return (
    <BottomSheet
      title="¿Qué debes evitar?"
      description="Ocultamos los platos que lo contienen según la carta. Ante una alergia grave, confirma trazas con el mozo."
      trigger={
        <Button variant={value.length ? "soft" : "outline"} className="min-h-12 shrink-0">
          <ShieldCheck />
          Alergias{value.length ? ` (${value.length})` : ""}
        </Button>
      }
      footer={
        <Button variant="ghost" disabled={!value.length} onClick={() => onChange([])}>
          Quitar filtros
        </Button>
      }
    >
      <AllergenPicker value={value} onChange={onChange} />
    </BottomSheet>
  );
}
