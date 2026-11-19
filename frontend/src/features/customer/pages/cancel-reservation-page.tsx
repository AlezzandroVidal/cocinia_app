import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, CalendarX } from "lucide-react";
import { useSearchParams } from "react-router";

import { Skeleton } from "@/components/ui/skeleton";
import { StatusScreen } from "@/features/customer/components/status-screen";
import { api } from "@/lib/api";

export function CancelReservationPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const cancel = useQuery({
    queryKey: ["cancel-reservation", token],
    queryFn: () =>
      api("/public/reservations/cancel", { method: "POST", body: { token }, anonymous: true }),
    enabled: token.length > 10,
    retry: false,
    staleTime: Infinity,
  });

  if (cancel.isPending && token.length > 10) return <Skeleton className="m-6 h-40 rounded-lg" />;
  if (cancel.isSuccess) {
    return (
      <StatusScreen
        icon={CalendarCheck}
        title="Reserva cancelada"
        description="Gracias por avisarnos. ¡Te esperamos otro día!"
      />
    );
  }
  return (
    <StatusScreen
      icon={CalendarX}
      title="No pudimos cancelar"
      description="El enlace no es válido, ya se usó o la reserva ya pasó. Llámanos si necesitas ayuda."
    />
  );
}
