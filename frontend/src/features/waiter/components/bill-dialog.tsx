import { LoaderCircle, Receipt } from "lucide-react";

import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCloseSession } from "@/features/waiter/api";
import { BillSummary } from "@/components/feedback/bill-summary";
import { useBill } from "@/lib/resources/sessions";

interface BillDialogProps {
  sessionId: string;
  tableNumber: number;
}

export function BillDialog({ sessionId, tableNumber }: BillDialogProps) {
  const { data: bill, isPending } = useBill(sessionId);
  const close = useCloseSession();

  return (
    <SidePanel
      title={`Cuenta de la mesa ${tableNumber}`}
      description="Precios con IGV incluido."
      trigger={
        <Button variant="soft" className="min-h-11">
          <Receipt />
          Cuenta
        </Button>
      }
      footer={
        <Button size="lg" disabled={close.isPending} onClick={() => close.mutate(sessionId)}>
          {close.isPending && <LoaderCircle className="animate-spin" />}
          Cobrar y cerrar mesa
        </Button>
      }
    >
      {isPending || !bill ? <Skeleton className="h-40" /> : <BillSummary bill={bill} />}
    </SidePanel>
  );
}
