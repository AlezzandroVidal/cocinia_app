import { CalendarDays } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { es } from "react-day-picker/locale";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { periodLabel, samePeriod, type Period, type PeriodPreset } from "@/lib/periods";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

interface DateRangeFilterProps {
  value: Period;
  onChange: (period: Period) => void;
  presets: PeriodPreset[];
}

// El calendario trabaja con fechas locales del navegador; la API, con días AAAA-MM-DD
const toDate = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const PILL =
  "flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors duration-200 hover:text-ink";
const ACTIVE = "bg-background text-primary-600 shadow-card hover:text-primary-600";

export function DateRangeFilter({ value, onChange, presets }: DateRangeFilterProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>();
  const wide = useMediaQuery("(min-width: 768px)");
  const preset = presets.find((p) => samePeriod(p.period(), value));

  const pick = (range: DateRange | undefined) => {
    setDraft(range);
    if (range?.from && range.to) {
      onChange({ start: toDay(range.from), end: toDay(range.to) });
      setOpen(false);
    }
  };

  return (
    <div
      role="group"
      aria-label="Periodo"
      className="scrollbar-none flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border bg-muted p-1"
    >
      {presets.map((p) => (
        <button
          key={p.label}
          type="button"
          aria-pressed={p === preset}
          className={cn(PILL, p === preset && ACTIVE)}
          onClick={() => onChange(p.period())}
        >
          {p.label}
        </button>
      ))}
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setDraft(undefined);
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Elegir fechas: ${periodLabel(value)}`}
            className={cn(PILL, !preset && ACTIVE)}
          >
            <CalendarDays className="size-4" />
            {preset ? "Fechas" : periodLabel(value)}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-0">
          <Calendar
            mode="range"
            locale={es}
            numberOfMonths={wide ? 2 : 1}
            defaultMonth={toDate(value.start)}
            selected={draft ?? { from: toDate(value.start), to: toDate(value.end) }}
            onSelect={pick}
            resetOnSelect
          />
          <p className="border-t px-3 py-2 text-xs text-muted-foreground">
            Elige el primer y el último día.
          </p>
        </PopoverContent>
      </Popover>
    </div>
  );
}
