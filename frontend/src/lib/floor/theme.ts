// Konva dibuja en canvas y no entiende clases: se le pasa el color que resuelve cada clase de token
const PROBES = {
  card: "text-card",
  line: "text-line",
  ink: "text-ink",
  muted: "text-muted",
  mutedForeground: "text-muted-foreground",
  primary: "text-primary",
  primarySoft: "text-primary-50",
  primaryStrong: "text-primary-600",
  flame: "text-flame",
  cream: "text-cream",
  canvas: "text-canvas",
} as const;

export type FloorTheme = Record<keyof typeof PROBES, string> & { font: string };

export function readFloorTheme(): FloorTheme {
  const probe = document.createElement("span");
  probe.hidden = true;
  document.body.append(probe);
  const colors = Object.fromEntries(
    Object.entries(PROBES).map(([token, className]) => {
      probe.className = className;
      return [token, getComputedStyle(probe).color];
    }),
  );
  probe.remove();
  return { ...colors, font: getComputedStyle(document.body).fontFamily } as FloorTheme;
}
