import { BellRing, ClipboardPen, Users } from "lucide-react";
import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useOpenTable } from "@/features/waiter/api";
import { BillDialog } from "@/features/waiter/components/bill-dialog";
import { TABLE_STATE_LABEL, type TableStatus } from "@/features/waiter/lib/table-status";
import type { Table } from "@/lib/resources/tables";
import { cn } from "@/lib/utils";

const STATE_STYLE = {
  free: "bg-muted text-muted-foreground",
  occupied: "bg-primary-50 text-primary-600",
  check: "border border-flame bg-card text-flame",
  waiter: "bg-flame text-white",
  bill: "bg-ink text-background",
};

export function TableCard({ table, status }: { table: Table; status: TableStatus }) {
  const open = useOpenTable();
  const alert = status.state !== "free" && status.state !== "occupied";

  return (
    <Card
      role="group"
      aria-label={`Mesa ${table.number}`}
      className={cn("flex flex-col gap-4 p-5", alert && "ring-2 ring-flame")}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-2xl font-extrabold text-ink">Mesa {table.number}</div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Users className="size-4" />
            {table.seats} asientos
          </div>
        </div>
        <Badge className={cn("gap-1 rounded-full", STATE_STYLE[status.state])}>
          {alert && <BellRing className="size-3" />}
          {TABLE_STATE_LABEL[status.state]}
        </Badge>
      </div>
      {status.session ? (
        <div className="flex flex-wrap gap-2">
          <Button asChild className="min-h-11 flex-1">
            <Link to={`/staff/pos/${table.id}`}>
              <ClipboardPen />
              Tomar pedido
            </Link>
          </Button>
          <BillDialog sessionId={status.session.id} tableNumber={table.number} />
        </div>
      ) : (
        <Button
          variant="soft"
          className="min-h-11"
          disabled={open.isPending}
          onClick={() => open.mutate(table.id)}
        >
          Abrir mesa
        </Button>
      )}
    </Card>
  );
}
