import type { ElementKind } from "@/components/floor/types";
import type { FloorTheme } from "@/lib/floor/theme";

interface ElementSpec {
  label: string;
  width: number;
  height: number;
  /** Token del tema para el relleno; las paredes van sólidas y el resto suave */
  fill: (theme: FloorTheme) => string;
}

export const ELEMENTS: Record<ElementKind, ElementSpec> = {
  wall: { label: "Pared", width: 300, height: 14, fill: (t) => t.mutedForeground },
  window: { label: "Ventana", width: 160, height: 10, fill: (t) => t.line },
  door: { label: "Puerta", width: 80, height: 14, fill: (t) => t.primarySoft },
  bar: { label: "Barra", width: 260, height: 60, fill: (t) => t.cream },
  kitchen: { label: "Cocina", width: 220, height: 140, fill: (t) => t.muted },
  cashier: { label: "Caja", width: 110, height: 60, fill: (t) => t.cream },
  restroom: { label: "Baños", width: 140, height: 110, fill: (t) => t.muted },
  stairs: { label: "Escalera", width: 120, height: 200, fill: (t) => t.line },
  plant: { label: "Planta", width: 50, height: 50, fill: (t) => t.success },
  zone: { label: "Zona", width: 320, height: 220, fill: (t) => t.canvas },
};

export const ELEMENT_KINDS = Object.keys(ELEMENTS) as ElementKind[];
