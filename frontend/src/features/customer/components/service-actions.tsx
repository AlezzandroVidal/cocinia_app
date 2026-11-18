import { BellRing, Receipt } from "lucide-react";
import { useState } from "react";

import { BillSummary } from "@/components/feedback/bill-summary";
import { BottomSheet } from "@/components/feedback/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBill } from "@/features/customer/api";

interface ServiceActionsProps {
  session: string;
  calling: boolean;
  onCall: (kind: "waiter" | "bill") => void;
}

export function ServiceActions({ session, calling, onCall }: ServiceActionsProps) {
  const [billOpen, setBillOpen] = useState(false);
  const bill = useBill(session, billOpen);

  return (
    <div className="grid grid-cols-2 gap-3">
      <Button
        variant="outline"
        className="min-h-12"
        disabled={calling}
        onClick={() => onCall("waiter")}
      >
        <BellRing />
        Llamar al mozo
      </Button>
      <BottomSheet
        open={billOpen}
        onOpenChange={setBillOpen}
        title="Tu cuenta"
        description="Precios con IGV incluido. El pago se hace con el mozo o en caja."
        trigger={
          <Button variant="outline" className="min-h-12">
            <Receipt />
            Ver cuenta
          </Button>
        }
        footer={
          <Button
            size="lg"
            disabled={calling}
            onClick={() => {
              onCall("bill");
              setBillOpen(false);
            }}
          >
            Pedir la cuenta
          </Button>
        }
      >
        {bill.data ? <BillSummary bill={bill.data} /> : <Skeleton className="h-32" />}
      </BottomSheet>
    </div>
  );
}
