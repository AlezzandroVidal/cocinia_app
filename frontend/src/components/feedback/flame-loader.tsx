import { MinimalFlame } from "@/components/brand/minimal-flame";
import { cn } from "@/lib/utils";

interface FlameLoaderProps {
  label?: string;
  /** Ocupa toda la pantalla: carga inicial o cambio de módulo */
  fullScreen?: boolean;
}

export function FlameLoader({ label = "Encendiendo los fogones…", fullScreen }: FlameLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 p-10 text-center",
        fullScreen && "min-h-dvh bg-canvas",
      )}
    >
      <MinimalFlame className="h-28 w-20" />
      {/* Sombra de la llama sobre la mesa */}
      <div className="h-2 w-16 rounded-full bg-ink/10" />
      <p className="mt-2 text-sm font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}
