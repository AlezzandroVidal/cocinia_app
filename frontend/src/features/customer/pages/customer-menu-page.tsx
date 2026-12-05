import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { customerKeys, useCustomerActions, useCustomerQueries } from "@/features/customer/api";
import { AssistantSheet } from "@/features/customer/components/assistant-sheet";
import { CartSheet } from "@/features/customer/components/cart-sheet";
import { CustomerDock } from "@/features/customer/components/customer-dock";
import { CustomerHeader } from "@/features/customer/components/customer-header";
import { MenuSection } from "@/features/customer/components/menu-section";
import {
  OrderCelebration,
  type TakenOrder,
} from "@/features/customer/components/order-celebration";
import { OrdersBar } from "@/features/customer/components/orders-bar";
import { ServiceActions } from "@/features/customer/components/service-actions";
import { StatusScreen } from "@/features/customer/components/status-screen";
import { draftSummary } from "@/features/customer/lib/draft-summary";
import { notifyOrderChange } from "@/features/customer/lib/order-notice";
import {
  clearTableSession,
  loadTableSession,
  type StoredTableSession,
} from "@/features/customer/lib/table-session";
import type { ChatCartChange } from "@/lib/agent/chat-state";
import { ApiError } from "@/lib/api";
import { useMediaQuery } from "@/lib/use-media-query";

export function CustomerMenuPage() {
  const { slug = "" } = useParams();
  const [session] = useState(() => loadTableSession(slug));
  if (!session) {
    return (
      <StatusScreen
        pose="wave"
        title="Escanea el QR de tu mesa"
        description="Así sabemos dónde llevar tu pedido."
      />
    );
  }
  return <CustomerMenu slug={slug} session={session} />;
}

function CustomerMenu({ slug, session }: { slug: string; session: StoredTableSession }) {
  const queries = useCustomerQueries(session.token);
  const actions = useCustomerActions(session.token);
  const queryClient = useQueryClient();
  const wide = useMediaQuery("(min-width: 1024px)");
  const [chatOpen, setChatOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [taken, setTaken] = useState<TakenOrder | null>(null);
  const all = Object.values(queries);
  const ended = all.some((q) => (q.error as ApiError | null)?.status === 401);

  if (ended) {
    clearTableSession(slug);
    return (
      <StatusScreen
        pose="love"
        title="¡Gracias por tu visita!"
        description="Tu mesa ya se cerró. Escanea el QR de nuevo si vuelves a sentarte."
      />
    );
  }

  const { restaurant, menu, draft, orders } = queries;
  const summary = draftSummary(draft.data);

  const openCart = () => {
    setChatOpen(false);
    setCartOpen(true);
  };

  const addDish = (menu_item_id: string, name: string, quantity: number, notes: string | null) =>
    actions.add
      .mutateAsync({ menu_item_id, name, quantity, notes })
      .then(() => notifyOrderChange({ change: "added", name, quantity }, openCart));

  const sendOrder = (orderId: string, source: "menu" | "agent") => {
    // Se guarda lo enviado antes de que el borrador se vacíe al confirmar
    const lines = (draft.data?.items ?? []).map(({ name, quantity }) => ({ name, quantity }));
    return actions.send.mutateAsync({ orderId, source }).then(() => {
      setChatOpen(false);
      setCartOpen(false);
      setTaken({ lines });
    });
  };

  const sendFromCart = (orderId: string, note: string | null) => {
    const saveNote =
      note === (draft.data?.notes ?? null) ? Promise.resolve() : actions.note.mutateAsync(note);
    void saveNote.then(() => sendOrder(orderId, "menu")).catch(() => {});
  };

  const orderMore = () => {
    setTaken(null);
    document.getElementById("carta")?.scrollIntoView({ behavior: "smooth" });
  };

  // El agente cambió el pedido: se recarga y, si el chat no está a la vista, se avisa
  const onAgentOrderChange = (change: ChatCartChange) => {
    void queryClient.invalidateQueries({ queryKey: customerKeys.draft });
    void queryClient.invalidateQueries({ queryKey: customerKeys.bill });
    if (!wide && !chatOpen) notifyOrderChange(change, openCart);
  };

  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-7xl items-start gap-6 bg-canvas p-4 pb-28 lg:grid-cols-[minmax(0,1fr)_26rem] lg:p-6 lg:pb-28">
      <main className="flex min-w-0 flex-col gap-6">
        <CustomerHeader
          restaurantName={session.restaurantName}
          tableNumber={session.tableNumber}
          isOpen={restaurant.data?.is_open}
        />
        <OrdersBar orders={orders.data ?? []} />
        {menu.isError ? (
          <ErrorState onRetry={() => menu.refetch()} />
        ) : menu.isPending ? (
          <CardGridSkeleton count={4} />
        ) : (
          <MenuSection
            menu={menu.data}
            adding={actions.add.isPending}
            onAdd={(item, quantity, notes) => addDish(item.id, item.name, quantity, notes)}
          />
        )}
        <ServiceActions
          session={session.token}
          calling={actions.call.isPending}
          onCall={(kind) => actions.call.mutate(kind)}
        />
      </main>
      <AssistantSheet
        slug={slug}
        session={session.token}
        wide={wide}
        open={chatOpen}
        onOpenChange={setChatOpen}
        orderCount={summary.count}
        sending={actions.send.isPending}
        onAddDish={(dish) => void addDish(dish.id, dish.name, 1, null).catch(() => {})}
        onConfirm={(orderId) => sendOrder(orderId, "agent")}
        onOrderChange={onAgentOrderChange}
        onOpenCart={openCart}
      />
      <CustomerDock
        summary={summary}
        showAssistant={!wide}
        onOpenAssistant={() => setChatOpen(true)}
        onOpenCart={openCart}
      />
      <CartSheet
        draft={draft.data}
        open={cartOpen}
        onOpenChange={setCartOpen}
        sending={actions.send.isPending}
        onRemove={(lineId) => actions.remove.mutate(lineId)}
        onSaveNote={(note) => actions.note.mutate(note)}
        onSend={sendFromCart}
      />
      <OrderCelebration
        order={taken}
        onClose={() => setTaken(null)}
        onOrderMore={orderMore}
        onChat={() => {
          setTaken(null);
          setChatOpen(true);
        }}
      />
    </div>
  );
}
