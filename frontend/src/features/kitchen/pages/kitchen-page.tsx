import { ChefHat } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { TicketCard } from "@/features/kitchen/components/ticket-card";
import { useStaffProfile } from "@/lib/auth/use-staff-profile";
import { useNow } from "@/lib/use-now";
import { useChangeOrderStatus, useOrders, type OrderStatus } from "@/lib/resources/orders";

const COLUMNS: { status: OrderStatus; title: string; hint: string }[] = [
  { status: "pending", title: "Pendiente", hint: "Recién llegados" },
  { status: "preparing", title: "Preparando", hint: "En el fuego" },
  { status: "ready", title: "Listo", hint: "Por servir" },
];
const STATUSES = COLUMNS.map((c) => c.status);
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function KitchenPage() {
  const now = useNow();
  const role = useStaffProfile().data?.role;
  const orders = useOrders(STATUSES);
  const change = useChangeOrderStatus();

  if (orders.isError) return <ErrorState onRetry={() => orders.refetch()} />;
  if (orders.isPending) return <CardGridSkeleton count={3} />;

  // El más antiguo primero: se cocina en orden de llegada
  const sorted = [...orders.data].sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Cocina"
        description="Los pedidos llegan solos. Al servirse desaparecen del tablero."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {COLUMNS.map((column) => {
          const tickets = sorted.filter((o) => o.status === column.status);
          return (
            <section key={column.status} className="flex flex-col gap-3" aria-label={column.title}>
              <h2 className="flex items-center justify-between font-bold text-ink">
                <span>
                  {column.title}
                  <span className="ml-2 text-sm font-medium text-muted-foreground">
                    {column.hint}
                  </span>
                </span>
                <span className="rounded-full bg-card px-2.5 text-sm tabular-nums">
                  {tickets.length}
                </span>
              </h2>
              {tickets.length === 0 && (
                <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                  <ChefHat className="size-6" />
                  Vacío
                </div>
              )}
              <AnimatePresence initial={false} mode="popLayout">
                {tickets.map((order) => (
                  <motion.div
                    key={order.id}
                    layout
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                  >
                    <TicketCard
                      order={order}
                      now={now}
                      role={role}
                      busy={change.isPending}
                      onAdvance={(status) => change.mutate({ order, status })}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </section>
          );
        })}
      </div>
    </div>
  );
}
