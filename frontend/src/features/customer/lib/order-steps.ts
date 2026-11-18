import type { OrderStatus } from "@/lib/resources/orders";

export const STEPS = [
  { status: "pending", label: "Recibido" },
  { status: "preparing", label: "En cocina" },
  { status: "ready", label: "Listo" },
  { status: "served", label: "Servido" },
] as const;

export function stepIndex(status: OrderStatus): number {
  return STEPS.findIndex((step) => step.status === status);
}
