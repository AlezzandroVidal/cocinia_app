import { AnimatePresence, motion } from "motion/react";

import logoOnDark from "@/assets/brand/cocinia-logo-light.png";
import { Embers } from "@/components/brand/embers";
import { FireFlame } from "@/components/brand/fire-flame";
import { Fueguito, type FueguitoPose } from "@/components/brand/fueguito";

// Llamas de distinto tamaño y ritmo para que el fuego no se vea repetido
const FLAMES = [
  { size: "h-20 w-14 lg:h-36 lg:w-24", speed: 6 },
  { size: "h-32 w-20 lg:h-56 lg:w-36", speed: 5 },
  { size: "h-24 w-16 lg:h-44 lg:w-28", speed: 7 },
  { size: "h-40 w-24 lg:h-72 lg:w-44", speed: 4.5 },
  { size: "h-24 w-16 lg:h-44 lg:w-28", speed: 6.5 },
  { size: "h-32 w-20 lg:h-56 lg:w-36", speed: 5.5 },
  { size: "h-20 w-14 lg:h-36 lg:w-24", speed: 7.5 },
];

const MESSAGE: Record<string, string> = {
  wave: "¡Hola! ¿Listo para el servicio?",
  thinking: "Revisando tu cuenta…",
  sad: "Uy, algo no cuadra. ¿Revisas los datos?",
};

export function LoginHero({ pose }: { pose: FueguitoPose }) {
  return (
    <section className="relative isolate flex min-h-64 flex-col items-center justify-between overflow-hidden bg-night px-6 pt-8 text-cream lg:min-h-dvh lg:pt-12">
      <div className="absolute inset-x-0 bottom-0 -z-10 h-3/4 bg-[radial-gradient(ellipse_at_bottom,var(--color-flame)_0%,transparent_70%)] opacity-50" />
      <Embers className="-z-10" />

      <img src={logoOnDark} alt="Cocinia" className="h-7 w-auto lg:h-9" />

      <div className="flex flex-col items-center gap-3 text-center lg:gap-5">
        <div className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={pose}
              initial={{ opacity: 0, scale: 0.95, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            >
              <Fueguito
                pose={pose}
                float
                className="h-32 lg:h-56"
                alt="Fueguito, la mascota de Cocinia"
              />
            </motion.div>
          </AnimatePresence>
          <p
            aria-live="polite"
            className="absolute -top-2 left-full ml-1 hidden w-44 rounded-lg rounded-bl-sm bg-cream px-3 py-2 text-left text-sm font-semibold text-night shadow-card lg:block"
          >
            {MESSAGE[pose]}
          </p>
        </div>
        <div className="hidden max-w-sm lg:block">
          <h2 className="text-3xl font-extrabold">Tu cocina, siempre encendida</h2>
          <p className="mt-2 text-cream/70">
            Pedidos, mesas y un asistente que no se apaga en todo el servicio.
          </p>
        </div>
      </div>

      <div className="-mb-4 flex items-end justify-center lg:-mb-10" aria-hidden>
        {FLAMES.map((flame, index) => (
          <FireFlame key={index} className={`-mx-2 ${flame.size}`} speed={flame.speed} />
        ))}
      </div>
    </section>
  );
}
