import { motion } from "motion/react";

import angry from "@/assets/mascot/fueguito-angry.webp";
import checklist from "@/assets/mascot/fueguito-checklist.webp";
import cheer from "@/assets/mascot/fueguito-cheer.webp";
import cool from "@/assets/mascot/fueguito-cool.webp";
import laptop from "@/assets/mascot/fueguito-laptop.webp";
import love from "@/assets/mascot/fueguito-love.webp";
import presenting from "@/assets/mascot/fueguito-presenting.webp";
import running from "@/assets/mascot/fueguito-running.webp";
import serving from "@/assets/mascot/fueguito-serving.webp";
import sleeping from "@/assets/mascot/fueguito-sleeping.webp";
import stressed from "@/assets/mascot/fueguito-stressed.webp";
import surprised from "@/assets/mascot/fueguito-surprised.webp";
import tasting from "@/assets/mascot/fueguito-tasting.webp";
import thinking from "@/assets/mascot/fueguito-thinking.webp";
import trophy from "@/assets/mascot/fueguito-trophy.webp";
import wave from "@/assets/mascot/fueguito-wave.webp";
import { cn } from "@/lib/utils";

const POSES = {
  wave,
  thinking,
  cheer,
  serving,
  laptop,
  tasting,
  angry,
  surprised,
  sleeping,
  checklist,
  presenting,
  running,
  stressed,
  love,
  cool,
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
