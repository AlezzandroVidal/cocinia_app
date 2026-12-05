import { FlameShape } from "@/components/brand/flame-shape";

/** La llama del logo, en tres capas de fuego que laten a distinto ritmo (base en y = 136) */
export function HeroFlame({ className }: { className?: string }) {
  return (
    <svg viewBox="-75 -180 250 320" className={className} aria-hidden>
      <FlameShape logo width={115} height={300} color="var(--color-fire-orange)" speed={2.4} />
      <FlameShape
        logo
        width={82}
        height={225}
        color="var(--color-fire-yellow)"
        speed={1.9}
        delay={0.3}
      />
      <FlameShape
        logo
        width={48}
        height={140}
        color="var(--color-fire-core)"
        speed={1.5}
        delay={0.6}
      />
    </svg>
  );
}
