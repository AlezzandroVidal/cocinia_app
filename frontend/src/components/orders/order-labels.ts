export const SOURCE_LABEL = { menu: "Carta", agent: "Asistente", staff: "Mozo" } as const;

export const SHORT_DATE = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit",
  month: "short",
  timeZone: "America/Lima",
});

export const LONG_DATE = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Lima",
});
