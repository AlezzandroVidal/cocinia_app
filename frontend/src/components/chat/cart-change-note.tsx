import { Minus, Plus, ShoppingBag } from "lucide-react";
import { motion } from "motion/react";

import { Button } from "@/components/ui/button";
import type { ChatCartChange } from "@/lib/agent/chat-state";

interface CartChangeNoteProps {
  changes: ChatCartChange[];
  onView?: () => void;
}

export function CartChangeNote({ changes, onView }: CartChangeNoteProps) {
  if (changes.length === 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
      className="flex w-full max-w-md origin-top-left items-center gap-3 rounded-lg border border-success/30 bg-success/10 p-3"
      role="status"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-success/15 text-success">
        <ShoppingBag className="size-4" />
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <div className="font-semibold text-ink">Tu pedido se actualizó</div>
        <ul className="text-muted-foreground">
          {changes.map((item, index) => (
            <li key={index} className="flex items-center gap-1">
              {item.change === "added" ? (
                <Plus className="size-3 text-success" aria-label="Añadido" />
              ) : (
                <Minus className="size-3 text-danger" aria-label="Quitado" />
              )}
              <span className="truncate">
                {item.quantity} × {item.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {onView && (
        <Button size="sm" variant="outline" className="h-10 shrink-0 rounded-full" onClick={onView}>
          Ver pedido
        </Button>
      )}
    </motion.div>
  );
}
