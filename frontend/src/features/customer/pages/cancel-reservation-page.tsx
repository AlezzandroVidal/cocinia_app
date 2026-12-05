import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";

import { FlameLoader } from "@/components/feedback/flame-loader";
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

  if (cancel.isPending && token.length > 10)
    return <FlameLoader fullScreen label="Cancelando tu reserva…" />;
  if (cancel.isSuccess) {
    return (
      <StatusScreen
        pose="love"
        title="Reserva cancelada"
        description="Gracias por avisarnos. ¡Te esperamos otro día!"
      />
    );
  }
  return (
    <StatusScreen
      pose="stressed"
      title="No pudimos cancelar"
      description="El enlace no es válido, ya se usó o la reserva ya pasó. Llámanos si necesitas ayuda."
    />
  );
}
