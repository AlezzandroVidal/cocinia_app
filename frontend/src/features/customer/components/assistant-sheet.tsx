import { useState } from "react";

import flame from "@/assets/brand/cocinia-flame.png";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { ConfirmCard } from "@/components/chat/confirm-card";
import { DishStrip } from "@/components/chat/dish-strip";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import type { ChatDish } from "@/lib/agent/chat-state";
import { useAgentChat } from "@/lib/agent/use-agent-chat";

const SUGGESTIONS = [
  "¿Qué me recomiendas?",
  "Soy alérgico al gluten",
  "¿Qué bebidas tienen?",
  "Quiero pedir la cuenta",
];

interface AssistantSheetProps {
  slug: string;
  session: string;
  sending: boolean;
  onAddDish: (dish: ChatDish) => void;
  onConfirm: (orderId: string) => Promise<unknown>;
  onOrderChange: () => void;
}

export function AssistantSheet({
  slug,
  session,
  sending,
  onAddDish,
  onConfirm,
  onOrderChange,
}: AssistantSheetProps) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const scope = `cocinia:chat:${slug}`;
  const auth = { tableSession: session };
  const chat = useAgentChat({ auth, storageKey: scope, onOrderChange });

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <button
          aria-label="Abrir el asistente"
          className="fixed right-4 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)] z-40 flex items-center gap-2 rounded-full bg-ink py-2 pr-4 pl-2 text-sm font-bold text-white shadow-card transition-transform duration-150 ease-out-strong active:scale-[0.97]"
        >
          <img src={flame} alt="" className="size-8 rounded-full bg-cream p-1" />
          Pregúntale a Cocinia
        </button>
      </DrawerTrigger>
      <DrawerContent className="mx-auto h-[92dvh] max-h-[92dvh] w-full max-w-3xl px-4 pt-2">
        <ChatWorkspace
          chat={chat}
          scope={scope}
          auth={auth}
          header={
            <div className="flex items-center gap-3">
              <img src={flame} alt="" className="size-9" />
              <div>
                <DrawerTitle className="font-extrabold text-ink">Cocinia</DrawerTitle>
                <DrawerDescription>Te ayudo con la carta, alergias y tu pedido.</DrawerDescription>
              </div>
            </div>
          }
          welcome="¡Hola! Soy Cocinia. Puedo recomendarte platos, cuidar tus alergias y armar tu pedido. También puedes enviarme una foto. ¿Qué se te antoja?"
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
      </DrawerContent>
    </Drawer>
  );
}
