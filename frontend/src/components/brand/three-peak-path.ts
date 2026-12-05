// Silueta de tres picos (central alto, laterales bajos) en el mismo viewBox que flamePath
export function threePeakPath(width: number, height: number, lean: number): string {
  const cx = 50;
  const base = 136;
  const sway = lean / width;
  const left = { x: cx - width * 0.82 + lean * 0.4, y: base - height * (0.56 - sway * 0.25) };
  const right = { x: cx + width * 0.84 + lean * 0.4, y: base - height * (0.62 + sway * 0.25) };
  const tip = { x: cx + lean, y: base - height };
  const leftValley = { x: cx - width * 0.36, y: base - height * 0.42 };
  const rightValley = { x: cx + width * 0.34, y: base - height * 0.4 };
  return [
    `M${cx} ${base}`,
    `C${cx - width * 0.9} ${base} ${cx - width * 1.08} ${base - height * 0.3} ${left.x} ${left.y}`,
    `C${left.x + width * 0.14} ${left.y + height * 0.1} ${leftValley.x - width * 0.12} ${leftValley.y} ${leftValley.x} ${leftValley.y}`,
    `C${cx - width * 0.42} ${base - height * 0.66} ${tip.x - width * 0.18} ${base - height * 0.86} ${tip.x} ${tip.y}`,
    `C${tip.x + width * 0.22} ${base - height * 0.82} ${cx + width * 0.32} ${base - height * 0.6} ${rightValley.x} ${rightValley.y}`,
    `C${rightValley.x + width * 0.12} ${rightValley.y} ${right.x - width * 0.12} ${right.y + height * 0.1} ${right.x} ${right.y}`,
    `C${cx + width * 1.12} ${base - height * 0.32} ${cx + width * 0.9} ${base} ${cx} ${base}Z`,
  ].join(" ");
}
