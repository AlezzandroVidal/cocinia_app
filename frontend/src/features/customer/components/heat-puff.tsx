import { motion } from "motion/react";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const PUFFS = [
  { x: -5, size: 12, delay: 0.18 },
  { x: 4, size: 10, delay: 0.3 },
  { x: -1, size: 8, delay: 0.42 },
];

// Al añadir: el botón se enciende por dentro y suelta un hilo de humo
export function HeatPuff() {
  return (
    <>
      <span className="absolute inset-0 overflow-hidden rounded-full" aria-hidden>
        <motion.span
          className="absolute inset-0 bg-linear-to-t from-fire-core via-fire-yellow to-fire-orange"
          initial={{ y: "100%", opacity: 1 }}
          animate={{ y: ["100%", "0%", "0%"], opacity: [1, 1, 0] }}
          transition={{ duration: 0.9, times: [0, 0.3, 1], ease: EASE_OUT }}
        />
      </span>
      {PUFFS.map((puff) => (
        <motion.span
          key={puff.delay}
          aria-hidden
          className="pointer-events-none absolute top-0 left-1/2 rounded-full bg-muted-foreground/25 blur-[4px]"
          style={{ width: puff.size, height: puff.size, marginLeft: puff.x - puff.size / 2 }}
          initial={{ y: 0, scale: 0.5, opacity: 0 }}
          animate={{ y: -22, x: puff.x, scale: 1.6, opacity: [0, 0.8, 0] }}
          transition={{ duration: 0.9, delay: puff.delay, ease: "easeOut" }}
        />
      ))}
    </>
  );
}
