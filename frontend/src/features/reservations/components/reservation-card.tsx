import { Armchair, Mail, Phone, Users } from "lucide-react";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useReservationStatus } from "@/features/reservations/api";
import type { Reservation } from "@/lib/resources/reservations";
import { AREA_LABEL, localTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

const STATUS = {
  pending: { label: "Pendiente", style: "bg-background text-muted-foreground" },
  confirmed: { label: "Confirmada", style: "bg-primary-50 text-primary-600" },
  seated: { label: "En mesa", style: "bg-success text-background" },
  cancelled: { label: "Cancelada", style: "bg-muted text-muted-foreground line-through" },
};

export function ReservationCard({ reservation }: { reservation: Reservation }) {
  const change = useReservationStatus();
  const status = STATUS[reservation.status];
  const active = reservation.status === "confirmed" || reservation.status === "pending";

  return (
    <Card className={cn("flex flex-wrap items-center gap-4 p-4", !active && "opacity-70")}>
      <div className="w-16 text-2xl font-extrabold text-ink">
        {localTime(reservation.starts_at)}
      </div>
      <div className="min-w-40 flex-1">
        <div className="font-bold text-ink">{reservation.guest_name}</div>
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="size-4" />
            {reservation.party_size}
          </span>
          <span className="flex items-center gap-1">
            <Armchair className="size-4" />
            Mesa {reservation.table_number} · {AREA_LABEL[reservation.area]}
          </span>
          {reservation.email && (
            <span className="flex items-center gap-1">
              <Mail className="size-4" />
              {reservation.email}
            </span>
          )}
          {reservation.phone && (
            <a href={`tel:${reservation.phone}`} className="flex items-center gap-1 hover:text-ink">
              <Phone className="size-4" />
              {reservation.phone}
            </a>
          )}
        </div>
        {reservation.notes && <p className="text-sm text-primary-600">{reservation.notes}</p>}
      </div>
      <Badge className={cn("rounded-full", status.style)}>{status.label}</Badge>
      {active && (
        <div className="flex gap-2">
          <Button
            className="min-h-11"
            onClick={() => change.mutate({ id: reservation.id, status: "seated" })}
          >
            Sentar
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="outline" className="min-h-11">
                Cancelar
              </Button>
            }
            title={`¿Cancelar la reserva de ${reservation.guest_name}?`}
            description="La mesa queda libre para ese horario."
            confirmLabel="Cancelar reserva"
            onConfirm={() => change.mutate({ id: reservation.id, status: "cancelled" })}
          />
        </div>
      )}
    </Card>
  );
}
