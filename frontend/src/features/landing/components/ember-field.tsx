import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

// Posición, tamaño y ritmo fijos: el fuego no cambia en cada render
const EMBERS = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 3 + (i % 4) * 2,
  duration: 5 + (i % 5) * 1.3,
  delay: (i * 0.45) % 6,
  drift: ((i % 3) - 1) * 40,
  hot: i % 3 === 0,
}));

/** Brasas que suben y se apagan detrás del contenido */
export function EmberField({ className }: { className?: string }) {
  const still = useReducedMotion();
  if (still) return null;
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      {EMBERS.map((ember, i) => (
        <motion.span
          key={i}
          className={cn(
            "absolute bottom-0 rounded-full blur-[1px]",
            ember.hot ? "bg-fire-yellow" : "bg-fire-orange",
          )}
          style={{ left: `${ember.left}%`, width: ember.size, height: ember.size }}
          initial={{ y: 0, x: 0, opacity: 0 }}
          animate={{ y: "-110vh", x: ember.drift, opacity: [0, 1, 1, 0] }}
          transition={{
            duration: ember.duration,
            delay: ember.delay,
            repeat: Infinity,
            ease: "easeOut",
            times: [0, 0.1, 0.7, 1],
          }}
        />
      ))}
    </div>
  );
}
