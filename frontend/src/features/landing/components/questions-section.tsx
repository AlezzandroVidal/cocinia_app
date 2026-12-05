import { ArrowUpRight, CalendarSearch, Clock3, CreditCard, Leaf, Salad, Wheat } from "lucide-react";
import { motion } from "motion/react";

import { Fueguito } from "@/components/brand/fueguito";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const QUESTIONS = [
  { icon: Salad, text: "¿Qué me recomiendas para dos personas?" },
  { icon: Wheat, text: "¿Qué platos no tienen gluten?" },
  { icon: Leaf, text: "¿Tienen opciones vegetarianas?" },
  { icon: Clock3, text: "¿Qué horario tienen?" },
  { icon: CreditCard, text: "¿Qué medios de pago aceptan?" },
  { icon: CalendarSearch, text: "¿Hay mesa para 4 este sábado a las 8 de la noche?" },
];

export function QuestionsSection({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <section id="preguntas" className="relative scroll-mt-16 overflow-hidden bg-cream py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col gap-4">
          <span className="text-sm font-bold tracking-widest text-primary uppercase">
            Preguntas
          </span>
          <h2 className="text-4xl font-extrabold text-ink md:text-5xl">Pregunta lo que quieras</h2>
          <p className="text-muted-foreground">
            Fueguito conoce la carta, los alérgenos, los horarios y las mesas libres. Te responde al
            instante y, si quieres, te deja la reserva lista.
          </p>
          <Fueguito
            pose="thinking"
            float
            className="mt-2 h-28 self-center md:mt-4 md:h-44 md:self-start"
          />
        </div>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {QUESTIONS.map(({ icon: Icon, text }, i) => (
            <motion.li
              key={text}
              initial={{ opacity: 0, y: 20, rotate: i % 2 ? 1.5 : -1.5 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, delay: i * 0.06, ease: EASE_OUT }}
            >
              <button
                onClick={() => onAsk(text)}
                className="group flex min-h-24 w-full items-start gap-3 rounded-xl bg-background p-4 text-left shadow-card transition-transform hover:-translate-y-1 active:scale-[0.98]"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-600 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="size-5" />
                </span>
                <span className="flex-1 font-semibold text-ink">{text}</span>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
              </button>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
