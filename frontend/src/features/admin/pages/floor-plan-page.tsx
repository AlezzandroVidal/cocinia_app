import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { FloorPlanEditor } from "@/features/admin/components/floor-plan-editor";
import { useFloor } from "@/lib/resources/tables";

export function FloorPlanPage() {
  const floor = useFloor();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Plano del salón"
        description="Arma el salón: mesas, sillas, barra, paredes y más. Se guarda para todo el restaurante."
      />
      {floor.isError ? (
        <ErrorState onRetry={() => floor.refetch()} />
      ) : floor.isPending ? (
        <CardGridSkeleton count={1} />
      ) : (
        <FloorPlanEditor key={floor.dataUpdatedAt} floor={floor.data} />
      )}
    </div>
  );
}
