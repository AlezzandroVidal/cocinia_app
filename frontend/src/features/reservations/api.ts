import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type Schemas } from "@/lib/api";

export type Reservation = Schemas["ReservationOut"];
export type Availability = Schemas["AvailabilityOut"];
export type Weather = Schemas["WeatherOut"];
export type ReservationInput = Schemas["ReservationIn"];

const keys = {
  day: (day: string) => ["reservations", day] as const,
  all: ["reservations"] as const,
};

export const useReservations = (day: string) =>
  useQuery({
    queryKey: keys.day(day),
    queryFn: () => api<Reservation[]>(`/reservations?day=${day}`),
  });

export const useAvailability = (day: string, party: number) =>
  useQuery({
    queryKey: ["availability", day, party],
    queryFn: () => api<Availability>(`/reservations/availability?day=${day}&party_size=${party}`),
    enabled: Boolean(day) && party > 0,
  });

export const useWeather = (at: string | null) =>
  useQuery({
    queryKey: ["weather", at],
    queryFn: () => api<Weather>(`/weather?at=${at}`),
    enabled: Boolean(at),
    staleTime: 600_000,
  });

export function useCreateReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ReservationInput) =>
      api<Reservation>("/reservations", { method: "POST", body }),
    onSuccess: (reservation) => {
      queryClient.invalidateQueries({ queryKey: keys.all });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      toast.success("Reserva confirmada", {
        description: `Mesa ${reservation.table_number} para ${reservation.party_size}`,
      });
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useReservationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: Schemas["ReservationStatusIn"]["status"];
    }) => api<Reservation>(`/reservations/${id}/status`, { method: "PATCH", body: { status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
    onError: (error) => toast.error(error.message),
  });
}
