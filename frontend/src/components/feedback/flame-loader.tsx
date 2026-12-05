import { FireFlame } from "@/components/brand/fire-flame";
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
        "flex flex-col items-center justify-center gap-4 p-10 text-center",
        fullScreen && "min-h-dvh bg-canvas",
      )}
    >
      <div className="relative">
        <FireFlame className="h-24 w-16" speed={5} />
        {/* Leños debajo de la llama */}
        <div className="mx-auto -mt-2 h-1.5 w-14 rounded-full bg-fire-ember/70 blur-[1px]" />
      </div>
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}
