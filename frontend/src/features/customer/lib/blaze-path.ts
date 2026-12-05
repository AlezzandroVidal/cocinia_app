// Borde de una llamarada continua en un lienzo de 1000 × 1000: lenguas unidas, sin huecos
const WIDTH = 1000;

// Pseudoaleatorio fijo: la misma llamarada en cada render, sin Math.random
const noise = (i: number, seed: number) => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

interface BlazeEdge {
  /** Altura (desde arriba) donde nacen las lenguas */
  base: number;
  /** Alto máximo de una lengua */
  reach: number;
  tongues: number;
  seed: number;
}

export function blazePath({ base, reach, tongues, seed }: BlazeEdge, frame: number): string {
  const slot = WIDTH / tongues;
  const valley = (i: number) => base - reach * 0.12 * noise(i, seed + frame);
  let d = `M0 ${valley(0).toFixed(1)}`;
  for (let i = 0; i < tongues; i++) {
    const height = reach * (0.45 + 0.55 * noise(i, seed * 7 + frame * 3));
    // Cada lengua se curva a un lado distinto en cada fotograma
    const curl = (noise(i, seed + frame * 5) - 0.5) * slot * 0.9;
    const tipX = slot * (i + 0.5) + curl;
    const tipY = base - height;
    const startX = slot * i;
    const endX = slot * (i + 1);
    d +=
      ` C${(startX + slot * 0.38).toFixed(1)} ${(valley(i) - height * 0.1).toFixed(1)}` +
      ` ${(tipX - slot * 0.3 - curl * 0.4).toFixed(1)} ${(tipY + height * 0.5).toFixed(1)}` +
      ` ${tipX.toFixed(1)} ${tipY.toFixed(1)}` +
      ` C${(tipX + slot * 0.12 - curl * 0.2).toFixed(1)} ${(tipY + height * 0.35).toFixed(1)}` +
      ` ${(endX - slot * 0.3).toFixed(1)} ${(valley(i + 1) - height * 0.18).toFixed(1)}` +
      ` ${endX.toFixed(1)} ${valley(i + 1).toFixed(1)}`;
  }
  return `${d} L${WIDTH} ${WIDTH} L0 ${WIDTH}Z`;
}
