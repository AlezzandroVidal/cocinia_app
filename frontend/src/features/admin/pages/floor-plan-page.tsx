import { LayoutPanelTop } from "lucide-react";
import { Link } from "react-router";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { Button } from "@/components/ui/button";
import { FloorPlanEditor } from "@/features/admin/components/floor-plan-editor";
import { useTables } from "@/lib/resources/tables";

export function FloorPlanPage() {
  const tables = useTables();
  const active = (tables.data ?? []).filter((t) => t.is_active);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Plano del salón"
        description="Arrastra las mesas a su lugar real; el mozo verá este plano en vivo."
      />
      {tables.isError ? (
        <ErrorState onRetry={() => tables.refetch()} />
      ) : tables.isPending ? (
        <CardGridSkeleton count={1} />
      ) : active.length === 0 ? (
        <EmptyState
          icon={LayoutPanelTop}
          title="Aún no hay mesas"
          action={
            <Button asChild>
              <Link to="/staff/admin/tables">Crear mesas</Link>
            </Button>
          }
        />
      ) : (
        <FloorPlanEditor key={tables.dataUpdatedAt} tables={active} />
      )}
    </div>
  );
}
