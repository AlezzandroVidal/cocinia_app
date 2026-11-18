import { BellRing, ChefHat, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { Link } from "react-router";

import { PageHeader } from "@/components/feedback/page-header";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useOpenCalls } from "@/lib/resources/calls";
import { useOrders } from "@/lib/resources/orders";
import { useOpenSessions } from "@/lib/resources/sessions";
import { useTables } from "@/lib/resources/tables";

const ACTIVE = ["pending", "preparing", "ready"] as const;

function Stat({
  to,
  icon: Icon,
  label,
  value,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  value?: string;
}) {
  return (
    <Link
      to={to}
      className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <Card className="flex items-center gap-4 p-5 transition-transform duration-200 ease-out-strong hover:-translate-y-0.5">
        <div className="grid size-12 place-items-center rounded-full bg-primary-50 text-primary-600">
          <Icon className="size-6" />
        </div>
        <div>
          <div className="text-sm text-muted-foreground">{label}</div>
          {value === undefined ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <div className="text-2xl font-extrabold text-ink">{value}</div>
          )}
        </div>
      </Card>
    </Link>
  );
}

export function DashboardPage() {
  const tables = useTables().data?.filter((t) => t.is_active);
  const sessions = useOpenSessions().data;
  const orders = useOrders(ACTIVE).data;
  const calls = useOpenCalls().data;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Panel" description="Cómo va el servicio ahora." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat
          to="/staff/floor"
          icon={UtensilsCrossed}
          label="Mesas ocupadas"
          value={tables && sessions ? `${sessions.length} / ${tables.length}` : undefined}
        />
        <Stat
          to="/staff/kitchen"
          icon={ChefHat}
          label="Pedidos en curso"
          value={orders?.length.toString()}
        />
        <Stat
          to="/staff/floor"
          icon={BellRing}
          label="Llamados pendientes"
          value={calls?.length.toString()}
        />
      </div>
    </div>
  );
}
