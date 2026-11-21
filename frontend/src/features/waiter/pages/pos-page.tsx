import { ArrowLeft, DoorOpen } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import {
  useAddDraftItem,
  useDraft,
  useOpenTable,
  useRemoveDraftLine,
  useSendToKitchen,
} from "@/features/waiter/api";
import { ALL, CategoryChips } from "@/components/menu/category-chips";
import { OrderPanel } from "@/features/waiter/components/order-panel";
import { ProductCard } from "@/features/waiter/components/product-card";
import { TableActivity } from "@/features/waiter/components/table-activity";
import { useFloorRealtime } from "@/features/waiter/hooks/use-floor-realtime";
import { useOpenCalls } from "@/lib/resources/calls";
import { useCategories, useMenuItems } from "@/lib/resources/menu";
import { useOpenSessions } from "@/lib/resources/sessions";
import { useTables } from "@/lib/resources/tables";

export function PosPage() {
  const { tableId = "" } = useParams();
  const [category, setCategory] = useState(ALL);
  const table = useTables().data?.find((t) => t.id === tableId);
  useFloorRealtime();
  const sessions = useOpenSessions();
  const calls = useOpenCalls().data?.filter((c) => c.table_id === tableId) ?? [];
  const categories = useCategories();
  const items = useMenuItems();
  const session = sessions.data?.find((s) => s.table_id === tableId);
  const isOpen = Boolean(session);
  const draft = useDraft(tableId, isOpen);
  const add = useAddDraftItem(tableId);
  const remove = useRemoveDraftLine(tableId);
  const send = useSendToKitchen(tableId);
  const open = useOpenTable();

  const back = (
    <Button asChild variant="ghost" className="min-h-11 self-start">
      <Link to="/staff/floor">
        <ArrowLeft />
        Salón
      </Link>
    </Button>
  );

  if (sessions.isPending || !table) return <CardGridSkeleton />;
  if (!session) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <EmptyState
          icon={DoorOpen}
          title={`La mesa ${table.number} no está abierta`}
          description="Ábrela para empezar a tomar el pedido."
          action={<Button onClick={() => open.mutate(tableId)}>Abrir mesa</Button>}
        />
      </div>
    );
  }

  const visible = (items.data ?? []).filter((i) => category === ALL || i.category_id === category);

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <section className="@container flex min-w-0 flex-1 flex-col gap-5">
        {back}
        <h1 className="text-xl font-extrabold text-ink">Mesa {table.number}</h1>
        <TableActivity session={session} calls={calls} />
        <CategoryChips categories={categories.data ?? []} value={category} onChange={setCategory} />
        {items.isError ? (
          <ErrorState onRetry={() => items.refetch()} />
        ) : items.isPending ? (
          <CardGridSkeleton />
        ) : (
          <div className="grid grid-cols-2 gap-4 @lg:grid-cols-3 @3xl:grid-cols-4">
            {visible.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                disabled={add.isPending}
                onAdd={() => add.mutate(item.id)}
              />
            ))}
          </div>
        )}
      </section>
      <OrderPanel
        tableNumber={table.number}
        order={draft.data}
        onRemove={(lineId) => remove.mutate(lineId)}
        onSend={(orderId) => send.mutate(orderId)}
        sending={send.isPending}
      />
    </div>
  );
}
