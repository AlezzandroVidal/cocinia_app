import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { PageHeader } from "@/components/feedback/page-header";
import { useRestaurant } from "@/features/admin/api";
import { SettingsForm } from "@/features/admin/components/settings-form";
import { useRestaurantId } from "@/lib/auth/use-staff-profile";

export function SettingsPage() {
  const restaurant = useRestaurant(useRestaurantId());
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Ajustes" description="Datos que usan la cuenta, el horario y el agente." />
      {restaurant.isError ? (
        <ErrorState onRetry={() => restaurant.refetch()} />
      ) : restaurant.isPending ? (
        <CardGridSkeleton count={2} />
      ) : (
        <SettingsForm key={restaurant.dataUpdatedAt} restaurant={restaurant.data} />
      )}
    </div>
  );
}
