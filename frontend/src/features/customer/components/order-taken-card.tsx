import { MessageCircle, Plus } from "lucide-react";
import { motion } from "motion/react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { Fueguito } from "@/components/brand/fueguito";
import { Button } from "@/components/ui/button";

export interface TakenOrder {
  lines: { name: string; quantity: number }[];
}

interface OrderTakenCardProps {
  order: TakenOrder;
  onOrderMore: () => void;
  onChat: () => void;
}

const SHOWN_LINES = 4;

// Tarjeta clara sobre el fuego: el texto oscuro se lee bien sin importar las llamas
export function OrderTakenCard({ order, onOrderMore, onChat }: OrderTakenCardProps) {
  const extra = order.lines.length - SHOWN_LINES;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
      transition={{ duration: 0.35, delay: 1.5, ease: [0.23, 1, 0.32, 1] }}
      className="relative mt-16 flex w-full max-w-sm flex-col items-center gap-4 rounded-xl bg-card px-6 pt-20 pb-6 text-center text-ink shadow-card"
    >
      <motion.div
        className="absolute -top-16"
        initial={{ scale: 0.6, rotate: -12 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 14, delay: 1.65 }}
      >
        <Fueguito pose="checklist" float className="h-32" alt="Fueguito con tu pedido anotado" />
      </motion.div>
      <div>
        <p className="text-sm font-bold tracking-wide text-primary-600 uppercase">
          Pedido completo
        </p>
        <DialogPrimitive.Title className="mt-1 text-2xl font-extrabold">
          ¡Tu pedido está tomado!
        </DialogPrimitive.Title>
        <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">
          Ya lo llevé a la cocina. Te aviso aquí cuando esté listo.
        </DialogPrimitive.Description>
      </div>
      {order.lines.length > 0 && (
        <ul className="w-full rounded-lg bg-muted px-4 py-3 text-left text-sm">
          {order.lines.slice(0, SHOWN_LINES).map((line) => (
            <li key={line.name} className="flex justify-between gap-3 py-0.5">
              <span className="truncate">{line.name}</span>
              <span className="font-bold tabular-nums">× {line.quantity}</span>
            </li>
          ))}
          {extra > 0 && <li className="pt-1 text-muted-foreground">y {extra} más</li>}
        </ul>
      )}
      <p className="font-semibold">¿Algo más para la mesa? ¿Una bebida, un postre?</p>
      <div className="flex w-full flex-col gap-2">
        <Button size="lg" className="h-12" onClick={onOrderMore}>
          <Plus />
          Pedir algo más
        </Button>
        <Button size="lg" variant="outline" className="h-12" onClick={onChat}>
          <MessageCircle />
          Hablar con Fueguito
        </Button>
        <DialogPrimitive.Close asChild>
          <Button variant="ghost" className="h-11">
            Volver a la carta
          </Button>
        </DialogPrimitive.Close>
      </div>
    </motion.div>
  );
}
