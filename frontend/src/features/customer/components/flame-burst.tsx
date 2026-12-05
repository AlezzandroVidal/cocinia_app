import { motion } from "motion/react";

import { MinimalFlame } from "@/components/brand/minimal-flame";

const SPARKS = [-60, -25, 15, 50, 85].map((angle) => (angle * Math.PI) / 180);

// Al añadir un plato: una llamita sale disparada del botón y suelta chispas
export function FlameBurst() {
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      <motion.span
        className="absolute bottom-1/2 left-1/2 -ml-5 block h-14 w-10"
        initial={{ y: 8, scale: 0.4, opacity: 0 }}
        animate={{ y: -46, scale: [0.4, 1.2, 0.9], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
      >
        <MinimalFlame className="size-full" />
      </motion.span>
      {SPARKS.map((angle) => (
        <motion.span
          key={angle}
          className="absolute top-1/2 left-1/2 size-1.5 rounded-full bg-fire-orange"
          initial={{ x: 0, y: 0, opacity: 1 }}
          animate={{ x: Math.cos(angle) * 30, y: -Math.abs(Math.sin(angle) * 30) - 6, opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        />
      ))}
    </span>
  );
}
