import { useState } from "react";

import flame from "@/assets/brand/cocinia-flame.png";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatThread } from "@/components/chat/chat-thread";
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
  const chat = useAgentChat({
    auth: { tableSession: session },
    storageKey: `cocinia:chat:${slug}`,
    onOrderChange,
  });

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
      <DrawerContent className="mx-auto h-[88dvh] max-h-[88dvh] w-full max-w-lg">
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <img src={flame} alt="" className="size-9" />
          <div>
            <DrawerTitle className="font-extrabold text-ink">Cocinia</DrawerTitle>
            <DrawerDescription>Te ayudo con la carta, alergias y tu pedido.</DrawerDescription>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <ChatThread
            messages={chat.messages}
            streaming={chat.streaming}
            onRate={chat.rate}
            welcome="¡Hola! Soy Cocinia. Puedo recomendarte platos, cuidar tus alergias y armar tu pedido. ¿Qué se te antoja?"
            renderExtras={(message) => (
              <>
                {message.dishes.length > 0 && (
                  <DishStrip dishes={message.dishes} onAdd={onAddDish} />
                )}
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
        </div>
        <div className="border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <ChatComposer disabled={chat.streaming} suggestions={SUGGESTIONS} onSend={chat.send} />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
