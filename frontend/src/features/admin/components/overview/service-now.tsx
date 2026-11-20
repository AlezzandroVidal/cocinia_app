import { BellRing, CalendarDays, Receipt } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MeterRow } from "@/features/admin/components/overview/meter-row";
import { localDay, localTime } from "@/lib/dates";
import { useOpenCalls } from "@/lib/resources/calls";
import { useOrders } from "@/lib/resources/orders";
import { useReservations } from "@/lib/resources/reservations";

const ACTIVE = ["pending", "preparing", "ready"] as const;
const STAGE = [
  { status: "pending", label: "Por preparar" },
  { status: "preparing", label: "En cocina" },
  { status: "ready", label: "Listos para servir" },
] as const;

function Heading({ title, count }: { title: string; count?: number }) {
  return (
    <h3 className="flex items-center justify-between text-sm font-bold text-ink">
      {title}
      {count !== undefined && <span className="text-muted-foreground">{count}</span>}
    </h3>
  );
}

export function ServiceNow() {
  const orders = useOrders(ACTIVE).data;
  const calls = useOpenCalls().data;
  const reservations = useReservations({ start: localDay(), end: localDay() }).data?.filter(
    (r) => r.status !== "cancelled",
  );
  const max = Math.max(
    1,
    ...STAGE.map((s) => orders?.filter((o) => o.status === s.status).length ?? 0),
  );

  return (
    <Card className="flex flex-col gap-5 p-5">
      <div>
        <h2 className="font-bold text-ink">Servicio en vivo</h2>
        <p className="text-sm text-muted-foreground">Se actualiza solo durante el turno.</p>
      </div>
      <section className="flex flex-col gap-3">
        <Heading title="Pedidos en curso" count={orders?.length} />
        {orders ? (
          STAGE.map((stage) => {
            const n = orders.filter((o) => o.status === stage.status).length;
            return (
              <MeterRow
                key={stage.status}
                label={stage.label}
                value={n}
                max={max}
                display={String(n)}
              />
            );
          })
        ) : (
          <Skeleton className="h-20" />
        )}
      </section>
      <section className="flex flex-col gap-2">
        <Heading title="Llamados abiertos" count={calls?.length} />
        {calls?.length === 0 && (
          <p className="text-sm text-muted-foreground">Ninguna mesa espera.</p>
        )}
        {calls?.slice(0, 4).map((call) => (
          <div
            key={call.id}
            className="flex items-center gap-3 rounded-md bg-background p-2.5 text-sm"
          >
            {call.kind === "bill" ? (
              <Receipt className="size-4 text-flame" />
            ) : (
              <BellRing className="size-4 text-flame" />
            )}
            <span className="flex-1 font-medium text-ink">Mesa {call.table_number}</span>
            <span className="text-muted-foreground">
              {call.kind === "bill" ? "Cuenta" : "Mozo"} · {localTime(call.created_at)}
            </span>
          </div>
        ))}
      </section>
      <section className="flex flex-col gap-2">
        <Heading title="Reservas de hoy" count={reservations?.length} />
        {reservations?.length === 0 && (
          <p className="text-sm text-muted-foreground">Sin reservas para hoy.</p>
        )}
        {reservations?.slice(0, 4).map((r) => (
          <div
            key={r.id}
            className="flex items-center gap-3 rounded-md bg-background p-2.5 text-sm"
          >
            <CalendarDays className="size-4 text-primary-600" />
            <span className="w-12 font-semibold text-ink tabular-nums">
              {localTime(r.starts_at)}
            </span>
            <span className="min-w-0 flex-1 truncate">{r.guest_name}</span>
            <span className="text-muted-foreground">
              {r.party_size} pers. · Mesa {r.table_number ?? "—"}
            </span>
          </div>
        ))}
      </section>
    </Card>
  );
}
