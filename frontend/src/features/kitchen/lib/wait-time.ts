export type WaitLevel = "normal" | "warning" | "urgent";

const WARNING_MINUTES = 10;
const URGENT_MINUTES = 20;

export function minutesSince(iso: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
}

export function waitLevel(minutes: number): WaitLevel {
  if (minutes >= URGENT_MINUTES) return "urgent";
  if (minutes >= WARNING_MINUTES) return "warning";
  return "normal";
}
