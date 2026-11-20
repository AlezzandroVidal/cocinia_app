import { CalendarDays } from "lucide-react";
import { useState } from "react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { DateRangeFilter } from "@/components/filters/date-range-filter";
import { NewReservationPanel } from "@/features/reservations/components/new-reservation-panel";
import { ReservationCard } from "@/features/reservations/components/reservation-card";
import { localDay } from "@/lib/dates";
import { UPCOMING_PRESETS } from "@/lib/periods";
import { useReservations, type Reservation } from "@/lib/resources/reservations";
import { cn } from "@/lib/utils";

const FILTERS: { label: string; matches: (r: Reservation) => boolean }[] = [
  { label: "Activas", matches: (r) => r.status === "pending" || r.status === "confirmed" },
  { label: "En mesa", matches: (r) => r.status === "seated" },
  { label: "Canceladas", matches: (r) => r.status === "cancelled" },
  { label: "Todas", matches: () => true },
];
const DAY = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "America/Lima",
});

function byDay(rows: Reservation[]) {
  const groups = new Map<string, Reservation[]>();
  for (const r of rows) {
    const day = localDay(new Date(r.starts_at));
    groups.set(day, [...(groups.get(day) ?? []), r]);
  }
  return [...groups.entries()];
}

export function ReservationsPage() {
  const [period, setPeriod] = useState(UPCOMING_PRESETS[1].period);
  const [filter, setFilter] = useState(FILTERS[0]);
  const reservations = useReservations(period);
  const all = reservations.data ?? [];
  const shown = all.filter(filter.matches);
  const people = shown.reduce((sum, r) => sum + r.party_size, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Reservas"
        description={`${shown.length} reservas · ${people} personas`}
        actions={
          <NewReservationPanel defaultDay={period.start < localDay() ? localDay() : period.start} />
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <DateRangeFilter value={period} onChange={setPeriod} presets={UPCOMING_PRESETS} />
        <div
          role="group"
          aria-label="Estado"
          className="scrollbar-none flex max-w-full gap-1 overflow-x-auto rounded-full border bg-muted p-1"
        >
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={f === filter}
              onClick={() => setFilter(f)}
              className={cn(
                "min-h-9 shrink-0 rounded-full px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-ink",
                f === filter && "bg-background text-primary-600 shadow-card hover:text-primary-600",
              )}
            >
              {f.label} · {all.filter(f.matches).length}
            </button>
          ))}
        </div>
      </div>
      {reservations.isError ? (
        <ErrorState onRetry={() => reservations.refetch()} />
      ) : reservations.isPending ? (
        <CardGridSkeleton count={2} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Sin reservas en estas fechas"
          description="Prueba con otro rango o estado. Las reservas del asistente también aparecen aquí."
        />
      ) : (
        byDay(shown).map(([day, rows]) => (
          <section key={day} className="flex flex-col gap-3">
            <h2 className="font-bold text-ink first-letter:uppercase">
              {DAY.format(new Date(`${day}T17:00:00Z`))}
              <span className="ml-2 text-sm font-medium text-muted-foreground">
                {rows.length} · {rows.reduce((s, r) => s + r.party_size, 0)} personas
              </span>
            </h2>
            {rows.map((r) => (
              <ReservationCard key={r.id} reservation={r} />
            ))}
          </section>
        ))
      )}
    </div>
  );
}
