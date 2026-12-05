import { Check, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { HeatPuff } from "@/features/customer/components/heat-puff";

interface QuickAddButtonProps {
  name: string;
  /** Distinto de 0 justo después de añadir este plato; cambia en cada añadido */
  burst: number;
  onAdd: () => void;
}

export function QuickAddButton({ name, burst, onAdd }: QuickAddButtonProps) {
  const done = burst > 0;
  // Se enciende al tocar, sin esperar al servidor; el ✓ llega cuando se confirma
  const [heats, setHeats] = useState(0);
  return (
    <motion.button
      type="button"
      onClick={() => {
        setHeats((n) => n + 1);
        onAdd();
      }}
      aria-label={`Añadir ${name}`}
      whileTap={{ scale: 0.9 }}
      className="relative z-10 grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-card"
    >
      {heats > 0 && <HeatPuff key={heats} />}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={done ? "done" : "add"}
          className="relative"
          initial={{ scale: 0.5, rotate: -45, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          {done ? <Check className="size-5" /> : <Plus className="size-5" />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
