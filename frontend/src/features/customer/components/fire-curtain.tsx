import { motion, useReducedMotion } from "motion/react";

import { blazePath } from "@/features/customer/lib/blaze-path";

// De atrás hacia delante: cada capa más caliente, más baja y con lenguas más pequeñas
const LAYERS = [
  { fill: "url(#blaze-back)", base: 560, reach: 320, tongues: 9, seed: 1, speed: 2.2 },
  { fill: "var(--color-flame)", base: 650, reach: 280, tongues: 10, seed: 2, speed: 1.8 },
  { fill: "var(--color-fire-orange)", base: 740, reach: 220, tongues: 11, seed: 3, speed: 1.5 },
  { fill: "var(--color-fire-yellow)", base: 830, reach: 160, tongues: 13, seed: 4, speed: 1.25 },
  { fill: "var(--color-fire-core)", base: 910, reach: 80, tongues: 15, seed: 5, speed: 1 },
];
const FRAMES = [0, 1, 2, 3, 0];

const EMBERS = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: 0.6 + ((i * 13) % 20) / 10,
  size: 3 + (i % 3) * 2,
  drift: ((i * 29) % 40) - 20,
}));

function Blaze() {
  const still = useReducedMotion();
  return (
    <svg
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      className="absolute bottom-0 left-1/2 h-full w-full min-w-4xl -translate-x-1/2"
    >
      <defs>
        <linearGradient id="blaze-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-flame)" />
          <stop offset="0.6" stopColor="var(--color-fire-ember)" />
        </linearGradient>
      </defs>
      {LAYERS.map((layer) => {
        const frames = FRAMES.map((frame) => blazePath(layer, frame));
        return (
          <motion.path
            key={layer.seed}
            d={frames[0]}
            fill={layer.fill}
            animate={still ? undefined : { d: frames }}
            transition={{ duration: layer.speed * 2, repeat: Infinity, ease: "easeInOut" }}
          />
        );
      })}
    </svg>
  );
}

// Una sola llamarada sube y cubre la pantalla, baja y queda ardiendo; al salir se hunde
export function FireCurtain() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <motion.div
        className="absolute inset-0 bg-radial-[at_50%_100%] from-fire-ember to-fire-night"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.5, delay: 0.2 } }}
        transition={{ duration: 0.4, delay: 0.15 }}
      />
      <motion.div
        className="absolute inset-x-0 -top-[15vh] h-[130vh]"
        initial={{ y: "115vh" }}
        animate={{ y: ["115vh", "-12vh", "-3vh"] }}
        exit={{ y: "115vh", transition: { duration: 0.6, ease: "easeIn" } }}
        transition={{ duration: 2, times: [0, 0.4, 1], ease: [0.23, 1, 0.32, 1] }}
      >
        <Blaze />
        {/* Al subir del todo, el núcleo sigue tapando el borde inferior */}
        <div className="absolute inset-x-0 top-full h-[60vh] bg-fire-core" />
      </motion.div>
      <motion.div
        className="absolute inset-x-0 bottom-0 h-2/3 bg-radial-[at_50%_100%] from-fire-orange/40 to-transparent to-70%"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.7, 1] }}
        transition={{ duration: 3, delay: 1, repeat: Infinity, repeatType: "mirror" }}
      />
      {EMBERS.map((ember, index) => (
        <motion.span
          key={index}
          className="absolute bottom-0 rounded-full bg-fire-yellow shadow-[0_0_8px_var(--color-fire-orange)]"
          style={{ left: `${ember.left}%`, width: ember.size, height: ember.size }}
          initial={{ y: 0, opacity: 0 }}
          animate={{ y: "-85vh", x: ember.drift, opacity: [0, 1, 0] }}
          transition={{ duration: 2.6, delay: ember.delay, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}
