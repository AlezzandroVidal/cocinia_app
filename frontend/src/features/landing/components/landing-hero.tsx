import { CalendarHeart, QrCode, Sparkles } from "lucide-react";
import { motion } from "motion/react";

import grill from "@/assets/landing/grill.webp";
import { Fueguito } from "@/components/brand/fueguito";
import { Button } from "@/components/ui/button";

import { EmberField } from "./ember-field";
import { HeroFlame } from "./hero-flame";
import { RotatingWord } from "./rotating-word";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
// Platos que orbitan la llama: posición en el círculo y ritmo propio
const ORBIT = [
  { className: "left-[2%] top-[18%] size-24 md:size-28", float: 4.2 },
  { className: "right-[0%] top-[6%] size-20 md:size-24", float: 5 },
  { className: "right-[4%] bottom-[16%] size-28 md:size-32", float: 4.6 },
  { className: "left-[8%] bottom-[6%] size-20", float: 5.4 },
];

interface LandingHeroProps {
  name: string;
  isOpen?: boolean;
  photos: string[];
  onReserve: () => void;
  onAsk: () => void;
  onScan: () => void;
}

export function LandingHero({ name, isOpen, photos, onReserve, onAsk, onScan }: LandingHeroProps) {
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease: EASE_OUT },
  });
  return (
    <section
      id="inicio"
      className="relative isolate flex min-h-[100svh] items-center overflow-hidden bg-fire-night pt-24 pb-16 text-primary-foreground"
    >
      <img
        src={grill}
        alt=""
        className="absolute inset-0 -z-20 size-full object-cover opacity-25"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-fire-night/60 via-fire-night/80 to-fire-night" />
      <div className="absolute -bottom-40 left-1/2 -z-10 size-[44rem] -translate-x-1/2 rounded-full bg-fire-orange/25 blur-3xl" />
      <EmberField />

      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 md:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col items-start gap-6">
          <motion.span
            {...rise(0)}
            className="flex items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/5 px-3 py-1 text-xs font-semibold backdrop-blur"
          >
            <span
              className={
                isOpen ? "size-2 rounded-full bg-success" : "size-2 rounded-full bg-fire-orange"
              }
            />
            {name} · {isOpen ? "Abierto ahora" : "Reserva para tu próxima visita"}
          </motion.span>
          <motion.h1
            {...rise(0.1)}
            className="text-5xl leading-[1.05] font-extrabold tracking-tight md:text-7xl"
          >
            Cocina peruana{" "}
            <RotatingWord words={["al carbón", "con sazón", "sin esperas", "con alma"]} />
          </motion.h1>
          <motion.p {...rise(0.2)} className="max-w-lg text-lg text-primary-foreground/75">
            Reserva en segundos, pregúntale a Fueguito lo que quieras y, ya en tu mesa, escanea el
            QR para pedir sin esperar al mozo.
          </motion.p>
          <motion.div {...rise(0.3)} className="flex flex-wrap gap-3">
            <Button size="lg" onClick={onReserve} className="active:scale-[0.97]">
              <CalendarHeart /> Reservar mesa
            </Button>
            <Button size="lg" variant="soft" onClick={onAsk} className="active:scale-[0.97]">
              <Sparkles /> Pregúntale a Fueguito
            </Button>
            <Button
              size="lg"
              variant="ghost"
              onClick={onScan}
              className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground active:scale-[0.97]"
            >
              <QrCode /> Ya estoy en mi mesa
            </Button>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease: EASE_OUT }}
          className="relative mx-auto aspect-square w-full max-w-md"
        >
          <div className="absolute inset-[12%] rounded-full border border-dashed border-fire-yellow/30 motion-safe:animate-[spin_40s_linear_infinite]" />
          <HeroFlame className="absolute inset-x-[18%] top-[2%] bottom-[14%] drop-shadow-[0_0_40px_var(--color-fire-orange)]" />
          <Fueguito
            pose="presenting"
            float
            className="absolute bottom-0 left-1/2 h-32 -translate-x-1/2 md:h-40"
          />
          {photos.slice(0, ORBIT.length).map((photo, i) => (
            <motion.img
              key={photo}
              src={photo}
              alt=""
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
              transition={{
                opacity: { duration: 0.5, delay: 0.5 + i * 0.12 },
                scale: { duration: 0.6, delay: 0.5 + i * 0.12, ease: EASE_OUT },
                y: { duration: ORBIT[i].float, repeat: Infinity, ease: "easeInOut" },
              }}
              className={`absolute rounded-full border-4 border-fire-night object-cover shadow-card ring-2 ring-fire-orange/60 ${ORBIT[i].className}`}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
