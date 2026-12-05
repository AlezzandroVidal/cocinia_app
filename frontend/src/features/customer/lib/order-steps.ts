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

// Lo más urgente para el comensal: listo > en cocina > recibido > servido
const PRIORITY: OrderStatus[] = ["ready", "preparing", "pending", "served"];

export function headlineStatus(statuses: OrderStatus[]): OrderStatus | null {
  return PRIORITY.find((status) => statuses.includes(status)) ?? null;
}
