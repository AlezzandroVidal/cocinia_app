import { motion } from "motion/react";

import cooking from "@/assets/mascot/fueguito-cooking.webp";
import headset from "@/assets/mascot/fueguito-headset.webp";
import idea from "@/assets/mascot/fueguito-idea.webp";
import laptop from "@/assets/mascot/fueguito-laptop.webp";
import love from "@/assets/mascot/fueguito-love.webp";
import notepad from "@/assets/mascot/fueguito-notepad.webp";
import sad from "@/assets/mascot/fueguito-sad.webp";
import serving from "@/assets/mascot/fueguito-serving.webp";
import sleeping from "@/assets/mascot/fueguito-sleeping.webp";
import thinking from "@/assets/mascot/fueguito-thinking.webp";
import trophy from "@/assets/mascot/fueguito-trophy.webp";
import wave from "@/assets/mascot/fueguito-wave.webp";
import { cn } from "@/lib/utils";

const POSES = {
  wave,
  thinking,
  cooking,
  sleeping,
  serving,
  love,
  notepad,
  laptop,
  idea,
  sad,
  headset,
  trophy,
};

export type FueguitoPose = keyof typeof POSES;

interface FueguitoProps {
  pose?: FueguitoPose;
  className?: string;
  /** Flota suavemente, como una llama encendida */
  float?: boolean;
  alt?: string;
}

export function Fueguito({ pose = "wave", className, float = false, alt = "" }: FueguitoProps) {
  return (
    <motion.img
      src={POSES[pose]}
      alt={alt}
      draggable={false}
      animate={float ? { y: [0, -5, 0] } : undefined}
      transition={float ? { duration: 3, repeat: Infinity, ease: "easeInOut" } : undefined}
      className={cn("pointer-events-none object-contain select-none", className)}
    />
  );
}
