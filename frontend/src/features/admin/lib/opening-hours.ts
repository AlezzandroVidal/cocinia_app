export const DAYS = [
  ["mon", "Lunes"],
  ["tue", "Martes"],
  ["wed", "Miércoles"],
  ["thu", "Jueves"],
  ["fri", "Viernes"],
  ["sat", "Sábado"],
  ["sun", "Domingo"],
] as const;

export type Day = (typeof DAYS)[number][0];
export type DayHours = { closed: boolean; open: string; close: string };
export type WeekHours = Record<Day, DayHours>;

const DEFAULT_RANGE = { open: "12:00", close: "23:00" };

// Formato en BD: {"tue": [["12:00", "23:00"]], "mon": []}; lista vacía = cerrado
export function parseHours(raw: unknown): WeekHours {
  const source = (raw ?? {}) as Record<string, [string, string][] | undefined>;
  return Object.fromEntries(
    DAYS.map(([day]) => {
      const range = source[day]?.[0];
      return [
        day,
        range
          ? { closed: false, open: range[0], close: range[1] }
          : { closed: true, ...DEFAULT_RANGE },
      ];
    }),
  ) as WeekHours;
}

export function serializeHours(hours: WeekHours): Record<Day, [string, string][]> {
  return Object.fromEntries(
    DAYS.map(([day]) => [day, hours[day].closed ? [] : [[hours[day].open, hours[day].close]]]),
  ) as Record<Day, [string, string][]>;
}
