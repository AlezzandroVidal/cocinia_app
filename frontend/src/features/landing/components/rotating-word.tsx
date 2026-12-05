import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Palabra que cambia sola, subiendo como una llama */
export function RotatingWord({ words, every = 2400 }: { words: string[]; every?: number }) {
  const still = useReducedMotion();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % words.length), every);
    return () => clearInterval(id);
  }, [still, every, words.length]);

  return (
    <span className="relative inline-grid overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={words[index]}
          initial={{ y: "100%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-100%", opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="bg-gradient-to-r from-fire-yellow via-fire-orange to-primary bg-clip-text pb-1 text-transparent"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
