import { useReducedMotion } from "motion/react";
import { useId } from "react";

import { cn } from "@/lib/utils";

const OUTER =
  "M50 148C18 148 6 120 12 92C18 64 36 52 40 26C42 14 46 6 50 0C54 18 66 30 74 46C86 70 96 96 88 120C82 138 68 148 50 148Z";
const MIDDLE =
  "M50 146C28 146 20 126 24 106C28 86 42 76 46 56C48 48 50 40 50 34C56 50 66 64 72 80C80 102 82 124 72 136C66 143 58 146 50 146Z";
const CORE =
  "M50 144C38 144 33 132 36 120C39 108 46 100 50 86C54 100 62 110 64 122C66 134 60 144 50 144Z";

const stop = (offset: number, token: string, opacity = 1) => (
  <stop offset={offset} style={{ stopColor: `var(${token})`, stopOpacity: opacity }} />
);

interface FireFlameProps {
  className?: string;
  /** Segundos que tarda el ruido en subir: menos es un fuego más vivo */
  speed?: number;
}

// Llama dibujada con ruido que sube (feTurbulence + feDisplacementMap): se mueve como fuego real
export function FireFlame({ className, speed = 7 }: FireFlameProps) {
  const id = useId().replace(/:/g, "");
  const still = useReducedMotion();

  return (
    <svg viewBox="-10 -10 120 170" className={cn("overflow-visible", className)} aria-hidden>
      <defs>
        <linearGradient id={`${id}-outer`} x1="0" y1="1" x2="0" y2="0">
          {stop(0, "--color-fire-yellow")}
          {stop(0.35, "--color-fire-orange")}
          {stop(0.72, "--color-flame")}
          {stop(1, "--color-fire-ember", 0)}
        </linearGradient>
        <linearGradient id={`${id}-middle`} x1="0" y1="1" x2="0" y2="0">
          {stop(0, "--color-fire-core")}
          {stop(0.45, "--color-fire-yellow")}
          {stop(1, "--color-fire-orange", 0.2)}
        </linearGradient>
        <radialGradient id={`${id}-core`} cx="0.5" cy="0.75" r="0.6">
          {stop(0, "--color-fire-core")}
          {stop(1, "--color-fire-yellow", 0.6)}
        </radialGradient>
        <filter id={`${id}-fire`} x="-40%" y="-40%" width="180%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.085" numOctaves={3} seed={7} />
          <feOffset dy="0" result="noise">
            {!still && (
              <animate
                attributeName="dy"
                from="0"
                to="-900"
                dur={`${speed}s`}
                repeatCount="indefinite"
              />
            )}
          </feOffset>
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale={18}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter id={`${id}-glow`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation={14} />
        </filter>
      </defs>
      <ellipse
        cx="50"
        cy="112"
        rx="42"
        ry="38"
        filter={`url(#${id}-glow)`}
        style={{ fill: "var(--color-fire-orange)", opacity: 0.45 }}
      />
      <g
        filter={`url(#${id}-fire)`}
        className="motion-fire origin-bottom animate-[flame-flicker_1.2s_ease-in-out_infinite] [transform-box:fill-box]"
      >
        <path d={OUTER} fill={`url(#${id}-outer)`} />
        <path d={MIDDLE} fill={`url(#${id}-middle)`} />
        <path d={CORE} fill={`url(#${id}-core)`} />
      </g>
    </svg>
  );
}
