import { useQuery } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";

export type Reservation = Schemas["ReservationOut"];

export const useReservations = (day: string) =>
  useQuery({
    queryKey: ["reservations", day],
    queryFn: () => api<Reservation[]>(`/reservations?day=${day}`),
  });
