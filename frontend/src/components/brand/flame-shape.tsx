import { motion, useReducedMotion } from "motion/react";

import { threePeakPath } from "@/components/brand/three-peak-path";

// Silueta de llama plana (como la cabeza de Fueguito) en un viewBox de 100 × 140, con base en y = 136
export function flamePath(width: number, height: number, lean: number): string {
  const cx = 50;
  const base = 136;
  return [
    `M${cx} ${base}`,
    `C${cx - width * 0.9} ${base} ${cx - width} ${base - height * 0.45} ${cx - width * 0.55} ${base - height * 0.7}`,
    `C${cx - width * 0.3} ${base - height * 0.85} ${cx + lean * 0.5 - width * 0.05} ${base - height * 0.9} ${cx + lean} ${base - height}`,
    `C${cx + lean * 0.6 + width * 0.25} ${base - height * 0.82} ${cx + width * 0.95} ${base - height * 0.6} ${cx + width * 0.8} ${base - height * 0.32}`,
    `C${cx + width * 0.7} ${base - height * 0.08} ${cx + width * 0.35} ${base} ${cx} ${base}Z`,
  ].join(" ");
}

interface FlameShapeProps {
  width: number;
  height: number;
  color: string;
  /** Segundos de un ciclo de parpadeo */
  speed: number;
  delay?: number;
  /** Inclinación propia de la punta, para que una fila de llamas no se vea repetida */
  tilt?: number;
  /** Tres picos como el logo; por defecto una sola punta */
  threePeaks?: boolean;
}

// Una capa de llama que se inclina y se estira; cada capa a su ritmo da el parpadeo
export function FlameShape({
  width,
  height,
  color,
  speed,
  delay = 0,
  tilt = 0,
  threePeaks = false,
}: FlameShapeProps) {
  const still = useReducedMotion();
  const path = threePeaks ? threePeakPath : flamePath;
  const frames = [
    path(width, height, tilt),
    path(width * 0.96, height * 1.06, tilt - width * 0.35),
    path(width * 1.03, height * 0.95, tilt + width * 0.25),
    path(width, height * 1.03, tilt - width * 0.1),
    path(width, height, tilt),
  ];
  return (
    <motion.path
      d={frames[0]}
      animate={still ? undefined : { d: frames }}
      transition={{ duration: speed, delay, repeat: Infinity, ease: "easeInOut" }}
      style={{ fill: color }}
    />
  );
}
