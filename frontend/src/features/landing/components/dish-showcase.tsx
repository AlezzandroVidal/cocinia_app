import { Clock, MessageCircleQuestion, Soup } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatPrice } from "@/lib/utils";

import type { PublicCategory } from "../api";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

interface DishShowcaseProps {
  categories: PublicCategory[] | undefined;
  onAsk: (question: string) => void;
}

export function DishShowcase({ categories, onAsk }: DishShowcaseProps) {
  const [active, setActive] = useState(0);
  const items = categories?.[active]?.items ?? [];
  return (
    <section id="carta" className="scroll-mt-16 bg-background py-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold tracking-widest text-primary uppercase">La carta</span>
          <h2 className="text-4xl font-extrabold text-ink md:text-5xl">
            Platos que se ven, se huelen
          </h2>
          <p className="max-w-xl text-muted-foreground">
            Toca un plato y Fueguito te cuenta todo: ingredientes, alérgenos y con qué acompañarlo.
          </p>
        </div>
        <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1" role="tablist">
          {(categories ?? []).map((category, i) => (
            <button
              key={category.name}
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={cn(
                "min-h-11 shrink-0 rounded-full px-5 text-sm font-bold whitespace-nowrap transition-colors active:scale-[0.97]",
                i === active ? "bg-ink text-background" : "bg-muted text-ink hover:bg-accent",
              )}
            >
              {category.name}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {!categories &&
            Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-80 rounded-xl" />)}
          {items.map((dish, i) => (
            <motion.button
              key={dish.id}
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.08, ease: EASE_OUT }}
              whileHover={{ y: -6 }}
              onClick={() => onAsk(`Cuéntame del ${dish.name}: ¿qué lleva y con qué lo acompaño?`)}
              className="group flex flex-col overflow-hidden rounded-xl bg-card text-left shadow-card"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-primary-50">
                {dish.image_url ? (
                  <img
                    src={dish.image_url}
                    alt={dish.name}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                ) : (
                  <Soup className="m-auto size-10 text-primary-600" />
                )}
                <span className="absolute top-3 right-3 rounded-full bg-background/90 px-3 py-1 text-sm font-extrabold text-ink backdrop-blur">
                  {formatPrice(dish.price)}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <h3 className="text-lg font-extrabold text-ink">{dish.name}</h3>
                <p className="line-clamp-2 text-sm text-muted-foreground">{dish.description}</p>
                <div className="mt-auto flex items-center justify-between pt-2 text-xs font-semibold text-muted-foreground">
                  {dish.prep_minutes ? (
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5" /> ~{dish.prep_minutes} min
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="flex items-center gap-1 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <MessageCircleQuestion className="size-3.5" /> Pregúntale a Fueguito
                  </span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
