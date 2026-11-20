export function formatMs(ms: number | null | undefined) {
  if (ms == null) return "—";
  return ms >= 1000 ? `${(ms / 1000).toFixed(1).replace(".", ",")} s` : `${ms} ms`;
}

export function satisfaction(up: number, down: number) {
  const total = up + down;
  return total ? `${Math.round((up / total) * 100)} %` : "—";
}

export function percent(rate: number | null | undefined) {
  return rate == null ? "—" : `${Math.round(rate * 1000) / 10} %`.replace(".", ",");
}
