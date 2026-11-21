import type { StaffRole } from "@/lib/auth/roles";
import type { OrderStatus } from "@/lib/resources/orders";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  draft: "Borrador",
  pending: "Pendiente",
  preparing: "Preparando",
  ready: "Listo",
  served: "Servido",
  cancelled: "Cancelado",
};

interface Step {
  status: OrderStatus;
  label: string;
  roles: StaffRole[];
}

// Igual que las transiciones del backend (orders/status.py)
const NEXT: Partial<Record<OrderStatus, Step>> = {
  pending: { status: "preparing", label: "Empezar", roles: ["kitchen", "admin"] },
  preparing: { status: "ready", label: "Listo", roles: ["kitchen", "admin"] },
  ready: { status: "served", label: "Servido", roles: ["waiter", "admin"] },
};

const PREVIOUS: Partial<Record<OrderStatus, OrderStatus>> = {
  preparing: "pending",
  ready: "preparing",
  served: "ready",
};

export function nextStep(status: OrderStatus, role: StaffRole | undefined): Step | null {
  const step = NEXT[status];
  return step && role && step.roles.includes(role) ? step : null;
}

/** Estado al que vuelve un pedido si se deshace el paso que lo llevó a `status`. */
export function undoTarget(from: OrderStatus, to: OrderStatus): OrderStatus | null {
  return PREVIOUS[to] === from ? from : null;
}
