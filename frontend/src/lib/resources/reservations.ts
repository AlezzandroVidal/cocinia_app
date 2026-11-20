import { useQuery } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";
import { periodQuery, type Period } from "@/lib/periods";

export type Reservation = Schemas["ReservationOut"];

export const useReservations = (period: Period) =>
  useQuery({
    queryKey: ["reservations", period.start, period.end],
    queryFn: () => api<Reservation[]>(`/reservations?${periodQuery(period)}`),
    placeholderData: (previous) => previous,
  });
