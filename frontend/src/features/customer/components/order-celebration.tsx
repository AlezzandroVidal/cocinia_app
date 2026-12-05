import { AnimatePresence, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useState } from "react";

import { Fueguito } from "@/components/brand/fueguito";
import { FireCurtain } from "@/features/customer/components/fire-curtain";
import { OrderTakenCard, type TakenOrder } from "@/features/customer/components/order-taken-card";

export type { TakenOrder };

interface OrderCelebrationProps {
  order: TakenOrder | null;
  onClose: () => void;
  onOrderMore: () => void;
  onChat: () => void;
}

// Fuego que cubre la pantalla, Fueguito corre a la cocina y confirma el pedido
export function OrderCelebration({ order, onClose, onOrderMore, onChat }: OrderCelebrationProps) {
  // Se conserva el último pedido para que la tarjeta no se vacíe mientras sale
  const [shown, setShown] = useState(order);
  if (order && order !== shown) setShown(order);
  const open = order !== null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AnimatePresence>
        {open && shown && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Content
              forceMount
              className="fixed inset-0 z-[60] overflow-y-auto outline-none"
            >
              <FireCurtain />
              <motion.div
                className="pointer-events-none fixed top-1/3 left-0"
                initial={{ x: "-40vw" }}
                animate={{ x: "120vw" }}
                transition={{ duration: 0.9, delay: 0.55, ease: "easeIn" }}
              >
                <Fueguito pose="running" className="h-28" />
              </motion.div>
              <div className="relative flex min-h-full items-center justify-center px-5 py-10">
                <OrderTakenCard order={shown} onOrderMore={onOrderMore} onChat={onChat} />
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
