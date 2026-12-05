import { MessageCircle, Plus } from "lucide-react";
import { motion } from "motion/react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { Fueguito } from "@/components/brand/fueguito";
import { Button } from "@/components/ui/button";
import { FireWall } from "@/features/customer/components/fire-wall";

export interface TakenOrder {
  lines: { name: string; quantity: number }[];
}

interface OrderCelebrationProps {
  order: TakenOrder | null;
  onClose: () => void;
  onOrderMore: () => void;
  onChat: () => void;
}

const SHOWN_LINES = 4;
const rise = (delay: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, delay, ease: [0.23, 1, 0.32, 1] as const },
});

// Momento de cierre del pedido: Fueguito lo anota, el fuego sube y ofrece seguir pidiendo, como un mozo
export function OrderCelebration({ order, onClose, onOrderMore, onChat }: OrderCelebrationProps) {
  const lines = order?.lines ?? [];
  const extra = lines.length - SHOWN_LINES;

  return (
    <DialogPrimitive.Root open={order !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby="order-taken-detail"
          className="fixed inset-0 z-[60] overflow-y-auto bg-night text-cream outline-none"
        >
          <FireWall />
          {/* min-h-full + justify-center: centrado sin cortar arriba si no cabe en pantallas bajas */}
          <div className="relative flex min-h-full flex-col items-center justify-center px-6 pt-8 pb-44 text-center sm:pb-64">
            <motion.div
              className="relative"
              initial={{ opacity: 0, scale: 0.6, y: 40, rotate: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.25 }}
            >
              <Fueguito
                pose="notepad"
                float
                className="h-28 sm:h-48"
                alt="Fueguito anotando tu pedido"
              />
              <motion.p
                {...rise(0.6)}
                className="absolute -top-3 left-[70%] w-max max-w-40 rounded-lg rounded-bl-sm bg-cream px-3 py-1.5 text-left text-sm font-bold text-night shadow-card"
              >
                ¡Anotado!
              </motion.p>
            </motion.div>

            <motion.div {...rise(0.45)} className="relative mt-4 flex max-w-sm flex-col gap-2">
              <DialogPrimitive.Title className="text-2xl font-extrabold sm:text-3xl">
                ¡Tu pedido está tomado!
              </DialogPrimitive.Title>
              <p id="order-taken-detail" className="text-cream/80">
                Ya lo llevé a la cocina. Te aviso aquí cuando esté listo.
              </p>
            </motion.div>

            {lines.length > 0 && (
              <motion.ul
                {...rise(0.55)}
                className="relative mt-4 w-full max-w-xs rounded-lg bg-cream/10 px-4 py-3 text-left text-sm backdrop-blur-sm"
              >
                {lines.slice(0, SHOWN_LINES).map((line) => (
                  <li key={line.name} className="flex justify-between gap-3 py-0.5">
                    <span className="truncate">{line.name}</span>
                    <span className="font-bold tabular-nums">× {line.quantity}</span>
                  </li>
                ))}
                {extra > 0 && <li className="pt-1 text-cream/70">y {extra} más</li>}
              </motion.ul>
            )}

            <motion.div
              {...rise(0.7)}
              className="relative mt-6 flex w-full max-w-xs flex-col gap-2"
            >
              <p className="mb-1 font-semibold">¿Algo más para la mesa? ¿Una bebida, un postre?</p>
              <Button size="lg" className="h-12" onClick={onOrderMore}>
                <Plus />
                Pedir algo más
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 border-cream/30 bg-transparent text-cream hover:bg-cream/10 hover:text-cream"
                onClick={onChat}
              >
                <MessageCircle />
                Hablar con Fueguito
              </Button>
              <DialogPrimitive.Close asChild>
                <Button
                  variant="ghost"
                  className="h-11 text-cream/80 hover:bg-cream/10 hover:text-cream"
                >
                  Listo, gracias
                </Button>
              </DialogPrimitive.Close>
            </motion.div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
