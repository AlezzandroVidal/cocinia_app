import { BellRing, Receipt, ScanQrCode, type LucideIcon } from "lucide-react";

import type { WaiterCall } from "@/lib/resources/calls";

export const CALL_KIND: Record<WaiterCall["kind"], { label: string; icon: LucideIcon }> = {
  waiter: { label: "Mozo", icon: BellRing },
  bill: { label: "Cuenta", icon: Receipt },
  scan: { label: "QR escaneado en mesa ocupada", icon: ScanQrCode },
};
