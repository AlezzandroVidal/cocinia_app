import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { Fueguito } from "@/components/brand/fueguito";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { DishStrip } from "@/components/chat/dish-strip";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useAgentChat } from "@/lib/agent/use-agent-chat";

import { LANDING_SLUG } from "../api";

const SUGGESTIONS = [
  "¿Hay mesa para 2 mañana a las 8 pm?",
  "¿Qué me recomiendas?",
  "¿Qué horario tienen?",
  "¿Tienen platos sin gluten?",
];
const WELCOME =
  "¡Hola! Soy Fueguito. Te cuento de la carta, resuelvo tus dudas y te reservo mesa: dime el día, la hora y cuántos son, como te salga.";
// El globo aparece cuando ya miraron un poco la página
const BUBBLE_DELAY_MS = 4000;

export interface AskRequest {
  id: number;
  text: string;
}

interface LandingAssistantProps {
  visitor?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: AskRequest | null;
}

export function LandingAssistant({ visitor, open, onOpenChange, request }: LandingAssistantProps) {
  const scope = `cocinia:landing-chat:${LANDING_SLUG}`;
  const auth = { visitor };
  const chat = useAgentChat({ auth, storageKey: scope });
  const [bubble, setBubble] = useState(false);
  const handled = useRef<number | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setBubble(true), BUBBLE_DELAY_MS);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    // Una pregunta pulsada en la página se envía una sola vez, ya con la identidad lista
    if (!request || !visitor || handled.current === request.id || chat.streaming) return;
    handled.current = request.id;
    void chat.send(request.text);
  }, [request, visitor, chat]);

  return (
    <>
      <div className="fixed right-4 bottom-4 z-40 flex items-end gap-2 md:right-6 md:bottom-6">
        <AnimatePresence>
          {bubble && !open && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9, x: 8 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.25 }}
              style={{ transformOrigin: "bottom right" }}
              onClick={() => onOpenChange(true)}
              className="mb-10 hidden max-w-52 rounded-xl rounded-br-sm bg-background p-3 text-left text-sm font-semibold text-ink shadow-card sm:block"
            >
              ¿Buscas mesa? Dime día y hora y te digo si hay sitio.
            </motion.button>
          )}
        </AnimatePresence>
        <button
          onClick={() => onOpenChange(true)}
          aria-label="Hablar con Fueguito"
          className="group relative grid size-16 place-items-center rounded-full bg-primary shadow-card transition-transform hover:scale-105 active:scale-[0.97] md:size-20"
        >
          <span className="absolute inset-3 rounded-full bg-primary/40 motion-safe:animate-ping" />
          <Fueguito pose="wave" className="relative h-12 md:h-16" />
        </button>
      </div>

      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="flex w-full flex-col gap-0 bg-background p-4 sm:max-w-md"
        >
          <SheetTitle className="sr-only">Fueguito, el asistente</SheetTitle>
          <SheetDescription className="sr-only">Dudas, carta y reservas.</SheetDescription>
          <ChatWorkspace
            compact
            noAttachments
            chat={chat}
            scope={scope}
            auth={auth}
            welcome={WELCOME}
            suggestions={SUGGESTIONS}
            header={
              <div className="flex flex-1 items-center gap-2.5">
                <Fueguito pose="wave" className="h-10 w-auto shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-ink">Fueguito</div>
                  <p className="truncate text-xs text-muted-foreground">
                    Reservas y dudas al instante
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Cerrar"
                  onClick={() => onOpenChange(false)}
                >
                  <X />
                </Button>
              </div>
            }
            renderExtras={(message) =>
              message.dishes.length > 0 && <DishStrip dishes={message.dishes} />
            }
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
