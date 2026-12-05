import { motion } from "motion/react";

// Borde superior de lenguas de fuego en estilo plano (como Fueguito), en un viewBox de 1000 × 300
function tonguePath(count: number, seed: number): string {
  const width = 1000 / count;
  const base = 260;
  let d = `M0 300 L0 ${base}`;
  for (let i = 0; i < count; i++) {
    const x0 = i * width;
    const height = 120 + ((i * 97 + seed * 53) % 130);
    const lean = (((i * 31 + seed * 17) % 40) - 20) * 0.6;
    const tipX = x0 + width * 0.5 + lean;
    const tipY = base - height;
    d += ` C${x0 + width * 0.12} ${base - height * 0.35} ${x0 + width * 0.3} ${base - height * 0.8} ${tipX} ${tipY}`;
    d += ` C${tipX + width * 0.08} ${base - height * 0.55} ${x0 + width * 0.9} ${base - height * 0.3} ${x0 + width} ${base}`;
  }
  return `${d} L1000 300 Z`;
}

// Atrás la capa oscura que cubre todo; las claras suben y reposan cada vez más abajo
const LAYERS = [
  { color: "var(--color-fire-ember)", peak: 0, rest: 0, tongues: 7, sway: 2.2 },
  { color: "var(--color-flame)", peak: 6, rest: 38, tongues: 9, sway: 1.7 },
  { color: "var(--color-fire-orange)", peak: 22, rest: 62, tongues: 8, sway: 1.4 },
  { color: "var(--color-fire-yellow)", peak: 42, rest: 80, tongues: 10, sway: 1.1 },
];

const RISE_SECONDS = 1.9;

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
          transition={{
            duration: RISE_SECONDS,
            times: [0, 0.45, 1],
            delay: index * 0.08,
            ease: [0.23, 1, 0.32, 1],
          }}
        >
          <motion.svg
            viewBox="0 0 1000 300"
            preserveAspectRatio="none"
            className="h-[30vh] w-full origin-bottom"
            animate={{ scaleY: [1, 1.12, 0.94, 1.07, 1], x: [0, -18, 12, -6, 0] }}
            transition={{ duration: layer.sway, repeat: Infinity, ease: "easeInOut" }}
          >
            <path d={tonguePath(layer.tongues, index + 1)} style={{ fill: layer.color }} />
          </motion.svg>
          <div className="-mt-px flex-1" style={{ background: layer.color }} />
        </motion.div>
      ))}
    </div>
  );
}
