import { motion } from "motion/react";

import { cn } from "@/lib/utils";

interface OrderCountBadgeProps {
  count: number;
  className?: string;
}

// Al cambiar la cantidad el número "salta": confirma de un vistazo que el plato entró
export function OrderCountBadge({ count, className }: OrderCountBadgeProps) {
  return (
    <motion.span
      key={count}
      initial={{ scale: 1.3 }}
      animate={{ scale: 1 }}
      transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
      className={cn(
        "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums",
        className,
      )}
    >
      {count}
    </motion.span>
  );
}
