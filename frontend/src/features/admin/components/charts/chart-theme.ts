// Recharts dibuja SVG: los colores vienen de las variables de los tokens, nunca de valores sueltos
export const CHART = {
  mark: "var(--primary)",
  grid: "var(--border)",
  axis: "var(--muted-foreground)",
  ink: "var(--foreground)",
  cursor: "var(--muted)",
  barSize: 24,
  radius: [4, 4, 0, 0] as [number, number, number, number],
  radiusRight: [0, 4, 4, 0] as [number, number, number, number],
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
};

const compact = new Intl.NumberFormat("es-PE", { notation: "compact", maximumFractionDigits: 1 });

export function moneyTick(value: number) {
  return value >= 10_000 ? `S/ ${compact.format(value)}` : `S/ ${value.toLocaleString("es-PE")}`;
}
