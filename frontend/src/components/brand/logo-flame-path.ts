// Contorno de cocinia-flame.png (512 × 508 px): llama roja con la llama blanca recortada dentro
const LOGO =
  "M213 2 C245 35 325 110 332 200 C335 245 330 280 326 298 C360 288 385 262 397 226 " +
  "C420 262 432 330 418 390 C405 445 350 490 290 508 C330 460 335 400 310 370 " +
  "C280 335 255 300 255 260 C215 300 200 360 213 418 C205 412 190 400 178 388 " +
  "C165 430 168 480 192 508 C140 490 95 440 92 360 C88 280 125 210 165 165 " +
  "C200 126 215 60 213 2Z";
const BASE = 508;
const HALF_WIDTH = 180;

// La llama del logo en el viewBox de flamePath (centro x = 50, base y = 136); lean dobla la punta
export function logoFlamePath(width: number, height: number, lean: number): string {
  return LOGO.replace(/(\d+) (\d+)/g, (_, x: string, y: string) => {
    const rise = (BASE - Number(y)) / BASE;
    const px = 50 + ((Number(x) - 256) * width) / HALF_WIDTH + lean * 0.5 * rise * rise;
    return `${px.toFixed(2)} ${(136 - rise * height).toFixed(2)}`;
  });
}
