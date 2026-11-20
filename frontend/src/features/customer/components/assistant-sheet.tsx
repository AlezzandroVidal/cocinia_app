import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

import flame from "@/assets/brand/cocinia-flame.png";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { ConfirmCard } from "@/components/chat/confirm-card";
import { DishStrip } from "@/components/chat/dish-strip";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { ChatDish } from "@/lib/agent/chat-state";
import { useAgentChat } from "@/lib/agent/use-agent-chat";
import { useMediaQuery } from "@/lib/use-media-query";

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
  sending: boolean;
  onAddDish: (dish: ChatDish) => void;
  onConfirm: (orderId: string) => Promise<unknown>;
  onOrderChange: () => void;
}

// En pantallas grandes el chat queda fijo junto a la carta; en el celular ocupa toda la pantalla
export function AssistantSheet(props: AssistantSheetProps) {
  const { slug, session, sending, onAddDish, onConfirm, onOrderChange } = props;
  const wide = useMediaQuery("(min-width: 1024px)");
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const scope = `cocinia:chat:${slug}`;
  const auth = { tableSession: session };
  const chat = useAgentChat({ auth, storageKey: scope, onOrderChange });

  const title = (
    <div className="flex items-center gap-3">
      <img src={flame} alt="" className="size-9" />
      <div className="min-w-0">
        <div className="font-extrabold text-ink">Cocinia</div>
        <p className="truncate text-sm text-muted-foreground">
          Te ayudo con la carta, alergias y tu pedido.
        </p>
      </div>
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
          {message.dishes.length > 0 && <DishStrip dishes={message.dishes} onAdd={onAddDish} />}
          {message.confirm && (
            <ConfirmCard
              confirm={message.confirm}
              busy={sending}
              done={sent.includes(message.confirm.order_id)}
              onConfirm={() =>
                onConfirm(message.confirm!.order_id).then(() =>
                  setSent((ids) => [...ids, message.confirm!.order_id]),
                )
              }
              onEdit={() => setOpen(false)}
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

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          aria-label="Abrir el asistente"
          className="fixed right-4 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)] z-40 flex items-center gap-2 rounded-full bg-ink py-2 pr-4 pl-2 text-sm font-bold text-background shadow-card transition-transform duration-150 ease-out-strong active:scale-[0.97]"
        >
          <img src={flame} alt="" className="size-8 rounded-full bg-cream p-1" />
          Pregúntale a Cocinia
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="flex h-dvh max-h-dvh flex-col gap-0 rounded-none border-none bg-background px-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
      >
        <SheetTitle className="sr-only">Asistente Cocinia</SheetTitle>
        <SheetDescription className="sr-only">
          Te ayudo con la carta, alergias y tu pedido.
        </SheetDescription>
        {workspace(
          <div className="flex items-center gap-1">
            <SheetClose asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-11"
                aria-label="Volver a la carta"
              >
                <ChevronDown />
              </Button>
            </SheetClose>
            {title}
          </div>,
        )}
      </SheetContent>
    </Sheet>
  );
}
