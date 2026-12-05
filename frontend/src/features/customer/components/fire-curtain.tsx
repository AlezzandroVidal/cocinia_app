import { motion } from "motion/react";

import { FlameShape } from "@/components/brand/flame-shape";

// Atrás la capa oscura que cubre todo; las claras suben y reposan cada vez más abajo
const LAYERS = [
  { color: "var(--color-fire-ember)", peak: 0, rest: 0, count: 6 },
  { color: "var(--color-flame)", peak: 6, rest: 40, count: 7 },
  { color: "var(--color-fire-orange)", peak: 22, rest: 63, count: 8 },
  { color: "var(--color-fire-yellow)", peak: 42, rest: 80, count: 9 },
];

const SPARKS = Array.from({ length: 14 }, (_, i) => ({
  left: (i * 41) % 100,
  delay: 0.3 + ((i * 17) % 20) / 10,
  size: 4 + (i % 3) * 2,
}));

// Valores fijos por posición: cada llama tiene su tamaño y su ritmo, sin Math.random
const vary = (i: number, seed: number, mod: number) => ((i * 37 + seed * 11) % mod) / mod;

function FlameRow({ color, count, seed }: { color: string; count: number; seed: number }) {
  return (
    <div className="flex h-[30vh] items-end justify-center">
      {Array.from({ length: count }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 100 140"
          preserveAspectRatio="xMidYMax meet"
          className="-mx-[4.5%] shrink-0"
          style={{ height: `${55 + vary(i, seed, 45) * 100}%`, width: `${(100 / count) * 1.6}%` }}
        >
          <FlameShape
            width={48}
            height={132}
            tilt={(vary(i, seed + 5, 7) - 0.5) * 36}
            color={color}
            speed={1 + vary(i, seed, 9)}
            delay={vary(i, seed + 3, 10)}
          />
        </svg>
      ))}
    </div>
  );
}

// Las llamas suben hasta tapar la pantalla, bajan y se quedan ardiendo; al salir se hunden
export function FireCurtain() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      {LAYERS.map((layer, index) => (
        <motion.div
          key={layer.color}
          className="absolute -inset-x-[10%] -top-[30vh] flex h-[130vh] flex-col"
          initial={{ y: "130vh" }}
          animate={{ y: ["130vh", `${layer.peak}vh`, `${layer.rest}vh`] }}
          exit={{ y: "130vh", transition: { duration: 0.6, delay: (3 - index) * 0.06 } }}
          transition={{ duration: 1.9, times: [0, 0.45, 1], delay: index * 0.08 }}
        >
          <FlameRow color={layer.color} count={layer.count} seed={index + 1} />
          <div className="-mt-px flex-1" style={{ background: layer.color }} />
        </motion.div>
      ))}
      {SPARKS.map((spark, index) => (
        <motion.span
          key={index}
          className="absolute bottom-0 rounded-full bg-fire-yellow"
          style={{ left: `${spark.left}%`, width: spark.size, height: spark.size }}
          initial={{ y: 0, opacity: 0 }}
          animate={{ y: "-90vh", opacity: [0, 1, 0] }}
          transition={{ duration: 2.4, delay: spark.delay, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}
