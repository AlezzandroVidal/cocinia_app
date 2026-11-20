import { localDay } from "@/lib/dates";

/** Días locales (AAAA-MM-DD), ambos incluidos. */
export interface Period {
  start: string;
  end: string;
}

export interface PeriodPreset {
  label: string;
  period: () => Period;
}

export function shiftDay(day: string, days: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function periodQuery({ start, end }: Period) {
  return `start=${start}&end=${end}`;
}

export function samePeriod(a: Period, b: Period) {
  return a.start === b.start && a.end === b.end;
}

const today = () => localDay();
const lastDays = (n: number) => () => ({ start: shiftDay(today(), 1 - n), end: today() });

export const PAST_PRESETS: PeriodPreset[] = [
  { label: "Hoy", period: lastDays(1) },
  { label: "7 días", period: lastDays(7) },
  { label: "30 días", period: lastDays(30) },
  { label: "Este mes", period: () => ({ start: `${today().slice(0, 8)}01`, end: today() }) },
];

export const UPCOMING_PRESETS: PeriodPreset[] = [
  { label: "Hoy", period: lastDays(1) },
  { label: "Próximos 7 días", period: () => ({ start: today(), end: shiftDay(today(), 6) }) },
  { label: "Últimos 7 días", period: lastDays(7) },
  {
    label: "30 días",
    period: () => ({ start: shiftDay(today(), -15), end: shiftDay(today(), 15) }),
  },
];

const DAY = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", timeZone: "UTC" });

export function periodLabel({ start, end }: Period) {
  const format = (day: string) => DAY.format(new Date(`${day}T12:00:00Z`));
  return start === end ? format(start) : `${format(start)} – ${format(end)}`;
}
