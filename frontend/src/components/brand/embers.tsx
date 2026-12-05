import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

// Valores fijos (no Math.random) para que no cambien en cada render
const EMBERS = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 2 + ((i * 7) % 4),
  drift: ((i * 53) % 80) - 40,
  duration: 3.5 + ((i * 11) % 30) / 10,
  delay: ((i * 13) % 40) / 10,
}));

export function Embers({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      aria-hidden
    >
      {EMBERS.map((ember, index) => (
        <span
          key={index}
          className="motion-fire absolute bottom-0 rounded-full bg-fire-yellow opacity-0 shadow-[0_0_8px_2px_var(--color-fire-orange)]"
          style={
            {
              left: `${ember.left}%`,
              width: ember.size,
              height: ember.size,
              "--x": `${ember.drift}px`,
              animation: `ember-rise ${ember.duration}s ease-out ${ember.delay}s infinite`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
