import { CalendarDays } from "lucide-react";
import { useState } from "react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Input } from "@/components/ui/input";
import { useReservations } from "@/features/reservations/api";
import { NewReservationPanel } from "@/features/reservations/components/new-reservation-panel";
import { ReservationCard } from "@/features/reservations/components/reservation-card";
import { localDay } from "@/features/reservations/lib/dates";

export function ReservationsPage() {
  const [day, setDay] = useState(localDay);
  const reservations = useReservations(day);
  const active = (reservations.data ?? []).filter((r) => r.status !== "cancelled");
  const people = active.reduce((sum, r) => sum + r.party_size, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Reservas"
        description={`${active.length} reservas · ${people} personas`}
        actions={
          <>
            <Input
              type="date"
              aria-label="Día"
              className="w-44"
              value={day}
              onChange={(e) => e.target.value && setDay(e.target.value)}
            />
            <NewReservationPanel defaultDay={day} />
          </>
        }
      />
      {reservations.isError ? (
        <ErrorState onRetry={() => reservations.refetch()} />
      ) : reservations.isPending ? (
        <CardGridSkeleton count={2} />
      ) : reservations.data.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Sin reservas este día"
          description="Las reservas del asistente también aparecen aquí."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {reservations.data.map((r) => (
            <ReservationCard key={r.id} reservation={r} />
          ))}
        </div>
      )}
    </div>
  );
}
