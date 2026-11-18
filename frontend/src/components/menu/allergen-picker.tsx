import { ALLERGEN_LABEL, ALLERGENS, type Allergen } from "@/lib/allergens";
import { cn } from "@/lib/utils";

interface AllergenPickerProps {
  value: Allergen[];
  onChange: (value: Allergen[]) => void;
}

export function AllergenPicker({ value, onChange }: AllergenPickerProps) {
  const toggle = (allergen: Allergen) =>
    onChange(value.includes(allergen) ? value.filter((a) => a !== allergen) : [...value, allergen]);

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Alérgenos">
      {ALLERGENS.map((allergen) => {
        const selected = value.includes(allergen);
        return (
          <button
            key={allergen}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(allergen)}
            className={cn(
              "min-h-9 rounded-full border px-3 text-sm font-medium text-muted-foreground transition-colors duration-150",
              selected && "border-primary bg-primary-50 text-primary-600",
            )}
          >
            {ALLERGEN_LABEL[allergen]}
          </button>
        );
      })}
    </div>
  );
}
