import type { InsightsSummary } from "@/features/insights/api";

export const ACTOR_LABEL = {
  customer: "Comensal",
  waiter: "Mozo",
  kitchen: "Cocina",
  admin: "Admin",
} as const;

export const SOURCE_LABEL = { agent: "Asistente", menu: "Carta", staff: "Personal" } as const;

export function formatMs(ms: number | null | undefined) {
  if (ms == null) return "—";
  return ms >= 1000 ? `${(ms / 1000).toFixed(1).replace(".", ",")} s` : `${ms} ms`;
}

export function satisfaction(up: number, down: number) {
  const total = up + down;
  return total ? `${Math.round((up / total) * 100)} %` : "—";
}

export function healthWarning(health: InsightsSummary["health"]) {
  if (health.configured_providers.length === 0)
    return "No hay claves de IA configuradas: el asistente no responde. Añádelas en backend/.env.";
  if (health.last_reply_failed)
    return "La última respuesta falló en todos los proveedores. Revisa las claves o la cuota.";
  return null;
}
