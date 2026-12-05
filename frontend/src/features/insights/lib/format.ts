import type { InsightsSummary } from "@/lib/resources/insights";

export const ACTOR_LABEL = {
  customer: "Comensal",
  visitor: "Visitante web",
  waiter: "Mozo",
  kitchen: "Cocina",
  admin: "Admin",
} as const;

export const SOURCE_LABEL = { agent: "Asistente", menu: "Carta", staff: "Personal" } as const;

export function healthWarning(health: InsightsSummary["health"]) {
  if (health.configured_providers.length === 0)
    return "No hay claves de IA configuradas: el asistente no responde. Añádelas en backend/.env.";
  if (health.last_reply_failed)
    return "La última respuesta falló en todos los proveedores. Revisa las claves o la cuota.";
  return null;
}
