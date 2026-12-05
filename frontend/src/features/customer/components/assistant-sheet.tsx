import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

import flame from "@/assets/brand/cocinia-flame.png";
import { CartChangeNote } from "@/components/chat/cart-change-note";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { ConfirmCard } from "@/components/chat/confirm-card";
import { DishStrip } from "@/components/chat/dish-strip";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { OrderPill } from "@/features/customer/components/order-pill";
import type { ChatCartChange, ChatDish } from "@/lib/agent/chat-state";
import { useAgentChat } from "@/lib/agent/use-agent-chat";

const SUGGESTIONS = [
  "¿Qué me recomiendas?",
  "Soy alérgico al gluten",
  "¿Qué bebidas tienen?",
  "Quiero pedir la cuenta",
];
const WELCOME =
  "¡Hola! Soy Cocinia. Puedo recomendarte platos, cuidar tus alergias y armar tu pedido. También puedes enviarme una foto. ¿Qué se te antoja?";

interface AssistantSheetProps {
  slug: string;
  session: string;
  /** En pantallas grandes el chat queda fijo junto a la carta */
  wide: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderCount: number;
  sending: boolean;
  onAddDish: (dish: ChatDish) => void;
  onConfirm: (orderId: string) => Promise<unknown>;
  onOrderChange: (change: ChatCartChange) => void;
  onOpenCart: () => void;
}

export function AssistantSheet(props: AssistantSheetProps) {
  const { slug, session, wide, open, onOpenChange, orderCount, sending } = props;
  const [sent, setSent] = useState<string[]>([]);
  const scope = `cocinia:chat:${slug}`;
  const auth = { tableSession: session };
  const chat = useAgentChat({ auth, storageKey: scope, onOrderChange: props.onOrderChange });

  const title = (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <img src={flame} alt="" className="size-9 shrink-0" />
      <div className="min-w-0">
        <div className="font-extrabold text-ink">Cocinia</div>
        <p className="truncate text-xs text-muted-foreground">Carta, alergias y tu pedido</p>
      </div>
      <OrderPill count={orderCount} onOpen={props.onOpenCart} />
    </div>
  );

  const workspace = (header: ReactNode) => (
    <ChatWorkspace
      compact
      chat={chat}
      scope={scope}
      auth={auth}
      header={header}
      welcome={WELCOME}
      suggestions={SUGGESTIONS}
      renderExtras={(message) => (
        <>
          {message.dishes.length > 0 && (
            <DishStrip dishes={message.dishes} onAdd={props.onAddDish} />
          )}
          <CartChangeNote changes={message.cart} onView={props.onOpenCart} />
          {message.confirm && (
            <ConfirmCard
              confirm={message.confirm}
              busy={sending}
              done={sent.includes(message.confirm.order_id)}
              onConfirm={() =>
                props
                  .onConfirm(message.confirm!.order_id)
                  .then(() => setSent((ids) => [...ids, message.confirm!.order_id]))
              }
              onEdit={props.onOpenCart}
            />
          )}
        </>
      )}
    />
  );

  if (wide) {
    return (
      <Card
        aria-label="Asistente Cocinia"
        className="sticky top-4 flex h-[calc(100dvh-2rem)] flex-col bg-background p-4"
      >
        {workspace(title)}
      </Card>
    );
  }

  // En el celular ocupa toda la pantalla; se abre desde la barra inferior
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="flex h-dvh max-h-dvh flex-col gap-0 rounded-none border-none bg-background px-3 pt-[max(0.5rem,env(safe-area-inset-top))]"
      >
        <SheetTitle className="sr-only">Asistente Cocinia</SheetTitle>
        <SheetDescription className="sr-only">
          Te ayudo con la carta, alergias y tu pedido.
        </SheetDescription>
        {workspace(
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-11 shrink-0"
              aria-label="Volver a la carta"
              onClick={() => onOpenChange(false)}
            >
              <ChevronDown />
            </Button>
            {title}
          </div>,
        )}
      </SheetContent>
    </Sheet>
  );
}
