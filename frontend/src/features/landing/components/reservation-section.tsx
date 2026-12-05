import { CalendarCheck2, MessageCircleHeart, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import limaNight from "@/assets/landing/lima-night.webp";
import { Fueguito } from "@/components/brand/fueguito";
import { Button } from "@/components/ui/button";
import { AREA_LABEL } from "@/lib/dates";

import { useLandingReservation } from "../api";
import { ReservationForm } from "./reservation-form";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const WHEN = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Lima",
});

interface ReservationSectionProps {
  visitor?: string;
  onAsk: (question: string) => void;
}

export function ReservationSection({ visitor, onAsk }: ReservationSectionProps) {
  const reserve = useLandingReservation(visitor);
  const done = reserve.data;
  return (
    <section
      id="reservar"
      className="relative isolate scroll-mt-16 overflow-hidden bg-fire-night py-24"
    >
      <img
        src={limaNight}
        alt=""
        loading="lazy"
        className="absolute inset-0 -z-20 size-full object-cover opacity-30"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-fire-night via-fire-night/85 to-fire-ember/70" />
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 px-5 md:grid-cols-[0.8fr_1.2fr]">
        <div className="flex min-w-0 flex-col gap-4 text-primary-foreground md:sticky md:top-24">
          <span className="text-sm font-bold tracking-widest text-fire-yellow uppercase">
            Reservas
          </span>
          <h2 className="text-4xl font-extrabold md:text-5xl">Tu mesa, lista antes de llegar</h2>
          <p className="text-primary-foreground/75">
            Mira las horas libres en vivo y reserva en segundos. Si llueve, te guardamos sitio en el
            salón.
          </p>
          <Button
            variant="soft"
            className="self-start active:scale-[0.97]"
            onClick={() => onAsk("Quiero reservar una mesa")}
          >
            <MessageCircleHeart /> Prefiero que me ayude Fueguito
          </Button>
        </div>

        <div className="min-w-0 rounded-xl bg-background p-5 shadow-card md:p-7">
          <AnimatePresence mode="wait" initial={false}>
            {done ? (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="flex flex-col items-center gap-3 py-6 text-center"
                role="status"
              >
                <Fueguito pose="cheer" className="h-36" />
                <h3 className="flex items-center gap-2 text-2xl font-extrabold text-ink">
                  <CalendarCheck2 className="text-success" /> ¡Reserva confirmada!
                </h3>
                <p className="text-muted-foreground">
                  {done.guest_name}, te esperamos el{" "}
                  <strong className="text-ink">{WHEN.format(new Date(done.starts_at))}</strong> ·
                  mesa {done.table_number} en {AREA_LABEL[done.area].toLowerCase()} para{" "}
                  {done.party_size}.
                </p>
                {done.email && (
                  <p className="text-sm text-muted-foreground">
                    Te enviamos la confirmación a {done.email}.
                  </p>
                )}
                <Button variant="outline" onClick={() => reserve.reset()}>
                  <RotateCcw /> Hacer otra reserva
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.2 }}
              >
                <ReservationForm
                  visitor={visitor}
                  busy={reserve.isPending}
                  error={reserve.error?.message}
                  onSubmit={(body) => reserve.mutate(body)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
