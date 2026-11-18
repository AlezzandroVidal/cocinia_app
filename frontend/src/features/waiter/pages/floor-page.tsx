import { UtensilsCrossed } from "lucide-react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { CallsList } from "@/features/waiter/components/calls-list";
import { TableCard } from "@/features/waiter/components/table-card";
import { useFloorRealtime } from "@/features/waiter/hooks/use-floor-realtime";
import { tableStatus } from "@/features/waiter/lib/table-status";
import { useOpenCalls } from "@/lib/resources/calls";
import { useOpenSessions } from "@/lib/resources/sessions";
import { useTables } from "@/lib/resources/tables";

export function FloorPage() {
  useFloorRealtime();
  const tables = useTables();
  const sessions = useOpenSessions();
  const calls = useOpenCalls();
  const queries = [tables, sessions, calls];

  const active = (tables.data ?? []).filter((t) => t.is_active);
  const occupied = sessions.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Salón" description={`${occupied} de ${active.length} mesas ocupadas`} />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <section className="min-w-0 flex-1">
          {queries.some((q) => q.isError) ? (
            <ErrorState onRetry={() => queries.forEach((q) => q.refetch())} />
          ) : queries.some((q) => q.isPending) ? (
            <CardGridSkeleton />
          ) : active.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="No hay mesas activas"
              description="El administrador las crea en Mesas y QR."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {active.map((table) => (
                <TableCard
                  key={table.id}
                  table={table}
                  status={tableStatus(table.id, sessions.data ?? [], calls.data ?? [])}
                />
              ))}
            </div>
          )}
        </section>
        <CallsList calls={calls.data ?? []} />
      </div>
    </div>
  );
}
