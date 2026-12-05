import { localDay } from "@/lib/dates";

const WEEKDAY = new Intl.DateTimeFormat("es-PE", { weekday: "short", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("es-PE", { month: "short", timeZone: "UTC" });

/** Los próximos días (hora de Lima) listos para mostrar como tarjetas */
export function nextDays(count: number, from = new Date()) {
  const start = new Date(`${localDay(from)}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(start.getTime() + i * 86_400_000);
    return {
      iso: date.toISOString().slice(0, 10),
      weekday: i === 0 ? "Hoy" : i === 1 ? "Mañana" : WEEKDAY.format(date).replace(".", ""),
      day: date.getUTCDate(),
      month: MONTH.format(date).replace(".", ""),
    };
  });
}
