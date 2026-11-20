const TIME = new Intl.DateTimeFormat("es-PE", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Lima",
});

export function localDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(date);
}

export function localTime(iso: string) {
  return TIME.format(new Date(iso));
}

export const AREA_LABEL = { indoor: "Salón", terrace: "Terraza", any: "Sin preferencia" } as const;
