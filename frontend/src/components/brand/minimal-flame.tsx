import { motion } from "motion/react";

import { FlameShape } from "@/components/brand/flame-shape";
import { cn } from "@/lib/utils";

const SPARKS = [
  { x: 30, delay: 0, drift: -10 },
  { x: 66, delay: 0.7, drift: 12 },
  { x: 48, delay: 1.3, drift: -4 },
];

// La llama del logo, que se mece y se estira, con chispas que suben
export function MinimalFlame({ className }: { className?: string }) {
  return (
    <svg viewBox="0 -20 100 160" className={cn("overflow-visible", className)} aria-hidden>
      <FlameShape logo width={48} height={136} color="var(--color-flame)" speed={1.6} />
      {SPARKS.map((spark) => (
        <motion.circle
          key={spark.x}
          cx={spark.x}
          cy={60}
          r={3}
          style={{ fill: "var(--color-fire-yellow)" }}
          initial={{ opacity: 0 }}
          animate={{ y: [0, -70], x: [0, spark.drift], opacity: [0, 1, 0], scale: [1, 0.4] }}
          transition={{ duration: 1.8, delay: spark.delay, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
    </svg>
  );
}
