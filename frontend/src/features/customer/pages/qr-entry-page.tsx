import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, useParams } from "react-router";
import { toast } from "sonner";

import { FlameLoader } from "@/components/feedback/flame-loader";
import { Button } from "@/components/ui/button";
import { exchangeQr, prefetchCustomerData } from "@/features/customer/api";
import { StatusScreen } from "@/features/customer/components/status-screen";
import { saveTableSession } from "@/features/customer/lib/table-session";
import { ApiError } from "@/lib/api";

export function QrEntryPage() {
  const { slug = "", token = "" } = useParams();
  const queryClient = useQueryClient();
  const grant = useQuery({
    queryKey: ["qr", token],
    queryFn: async () => {
      void import("@/features/customer/pages/customer-menu-page");
      const result = await exchangeQr(token);
      prefetchCustomerData(queryClient, result.token);
      saveTableSession(slug, {
        token: result.token,
        expiresAt: result.expires_at,
        tableNumber: result.table_number,
        restaurantName: result.restaurant_name,
      });
      if (result.table_was_occupied) {
        toast.info(`La mesa ${result.table_number} ya estaba ocupada`, {
          description: "Te uniste a su cuenta. Avisamos al mozo para que lo confirme.",
          duration: 8000,
        });
      }
      return result;
    },
    retry: false,
    staleTime: Infinity,
  });

  // Se quita el token del QR de la URL para que no quede en el historial
  if (grant.isSuccess) return <Navigate to={`/r/${slug}`} replace />;
  if (grant.isPending) return <FlameLoader fullScreen label="Preparando tu mesa…" />;

  const error = grant.error as ApiError;
  if (error.code === "restaurant_closed") {
    return (
      <StatusScreen
        pose="sleeping"
        title="Ahora estamos cerrados"
        description="Vuelve en nuestro horario de atención para pedir desde tu mesa."
      />
    );
  }
  if (error.status === 404 || error.code === "invalid_arguments") {
    return (
      <StatusScreen
        pose="thinking"
        title="Este QR no es válido"
        description="Puede que lo hayan cambiado. Pide al mozo el código actual de tu mesa."
      />
    );
  }
  return (
    <StatusScreen
      pose="stressed"
      title="No pudimos abrir tu mesa"
      description={error.message}
      action={<Button onClick={() => grant.refetch()}>Reintentar</Button>}
    />
  );
}
