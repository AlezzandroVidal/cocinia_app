import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { Fueguito } from "@/components/brand/fueguito";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { DishStrip } from "@/components/chat/dish-strip";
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
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const POP = {
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.9 },
  transition: { duration: 0.15 },
};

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

/** Chat flotante en la esquina: no tapa la página y se abre desde el botón de Fueguito */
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

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && onOpenChange(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open, onOpenChange]);

  return (
    <div className="fixed right-3 bottom-3 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Fueguito, el asistente"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            style={{ transformOrigin: "bottom right" }}
            className="flex h-[min(36rem,calc(100dvh-7rem))] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-xl border bg-background p-3 shadow-card sm:w-96"
          >
            <ChatWorkspace
              compact
              noAttachments
              chat={chat}
              scope={scope}
              auth={auth}
              welcome={WELCOME}
              suggestions={SUGGESTIONS}
              header={
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Fueguito pose="wave" className="h-10 w-auto shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold text-ink">Fueguito</div>
                    <p className="truncate text-xs text-muted-foreground">
                      Reservas y dudas al instante
                    </p>
                  </div>
                </div>
              }
              renderExtras={(message) =>
                message.dishes.length > 0 && <DishStrip dishes={message.dishes} />
              }
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-end gap-2">
        <AnimatePresence>
          {bubble && !open && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9, x: 8 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              style={{ transformOrigin: "bottom right" }}
              onClick={() => onOpenChange(true)}
              className="mb-8 hidden max-w-52 rounded-xl rounded-br-sm bg-background p-3 text-left text-sm font-semibold text-ink shadow-card sm:block"
            >
              ¿Buscas mesa? Dime día y hora y te digo si hay sitio.
            </motion.button>
          )}
        </AnimatePresence>
        <button
          onClick={() => onOpenChange(!open)}
          aria-label={open ? "Cerrar el chat" : "Hablar con Fueguito"}
          aria-expanded={open}
          className="relative grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-card transition-transform hover:scale-105 active:scale-[0.97] md:size-16"
        >
          {!open && (
            <span className="absolute inset-2 rounded-full bg-primary/40 motion-safe:animate-ping" />
          )}
          <AnimatePresence mode="wait" initial={false}>
            {open ? (
              <motion.span key="close" {...POP}>
                <X className="size-6" />
              </motion.span>
            ) : (
              <motion.span key="open" {...POP}>
                <Fueguito pose="wave" className="relative h-11 md:h-12" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </div>
  );
}
