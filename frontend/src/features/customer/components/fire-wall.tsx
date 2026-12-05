import { motion } from "motion/react";

import { Embers } from "@/components/brand/embers";
import { FireFlame } from "@/components/brand/fire-flame";

const FLAMES = [
  { size: "h-28 w-20 sm:h-40 sm:w-28", speed: 4 },
  { size: "h-44 w-28 sm:h-60 sm:w-40", speed: 3.5 },
  { size: "h-36 w-24 sm:h-48 sm:w-32", speed: 4.5 },
  { size: "h-56 w-36 sm:h-80 sm:w-52", speed: 3 },
  { size: "h-36 w-24 sm:h-48 sm:w-32", speed: 4.2 },
  { size: "h-44 w-28 sm:h-60 sm:w-40", speed: 3.8 },
  { size: "h-28 w-20 sm:h-40 sm:w-28", speed: 4.6 },
];

// Muro de fuego que sube desde abajo y se queda ardiendo detrás del mensaje
export function FireWall() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <motion.div
        className="absolute inset-x-0 bottom-0 h-2/3 bg-[radial-gradient(ellipse_at_bottom,var(--color-flame)_0%,transparent_70%)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.65] }}
        transition={{ duration: 1.2, times: [0, 0.4, 1] }}
      />
      <Embers />
      <motion.div
        className="absolute inset-x-0 -bottom-10 flex items-end justify-center"
        initial={{ y: "70%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
      >
        {FLAMES.map((flame, index) => (
          <FireFlame key={index} className={`-mx-3 shrink-0 ${flame.size}`} speed={flame.speed} />
        ))}
      </motion.div>
    </div>
  );
}
