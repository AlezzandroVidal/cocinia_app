import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api";
import type { Reservation } from "@/lib/resources/reservations";

export type PublicCategory = Schemas["PublicCategory"];
export type PublicRestaurant = Schemas["PublicRestaurantOut"];
export type Availability = Schemas["AvailabilityOut"];
export type ReservationInput = Schemas["ReservationIn"];
type Visit = Schemas["VisitOut"];

// Restaurante que muestra la landing pública
export const LANDING_SLUG = import.meta.env.VITE_LANDING_SLUG ?? "demo";
const STORAGE_KEY = `cocinia:visitor:${LANDING_SLUG}`;
// Margen para no usar un token a punto de vencer
const EXPIRY_MARGIN_MS = 60 * 60 * 1000;

function storedVisit(): Visit | null {
  try {
    const visit = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Visit | null;
    return visit && Date.parse(visit.expires_at) - EXPIRY_MARGIN_MS > Date.now() ? visit : null;
  } catch {
    return null;
  }
}

async function startVisit(): Promise<string> {
  const cached = storedVisit();
  if (cached) return cached.token;
  const visit = await api<Visit>("/public/visit", {
    method: "POST",
    body: { slug: LANDING_SLUG },
    anonymous: true,
  });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(visit));
  } catch {
    // Sin almacenamiento se pide otro token en la próxima visita
  }
  return visit.token;
}

/** Identidad anónima del visitante: la usan la carta, las reservas y el bot */
export const useVisitor = () =>
  useQuery({ queryKey: ["landing", "visitor"], queryFn: startVisit, staleTime: Infinity });

export const useLandingMenu = (visitor?: string) =>
  useQuery({
    queryKey: ["landing", "menu"],
    queryFn: () => api<PublicCategory[]>("/public/menu", { visitor }),
    enabled: Boolean(visitor),
  });

export const useLandingRestaurant = (visitor?: string) =>
  useQuery({
    queryKey: ["landing", "restaurant"],
    queryFn: () => api<PublicRestaurant>("/public/restaurant", { visitor }),
    enabled: Boolean(visitor),
  });

export const useLandingAvailability = (visitor: string | undefined, day: string, party: number) =>
  useQuery({
    queryKey: ["landing", "availability", day, party],
    queryFn: () =>
      api<Availability>(`/reservations/availability?day=${day}&party_size=${party}`, { visitor }),
    enabled: Boolean(visitor && day && party > 0),
  });

export function useLandingReservation(visitor?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ReservationInput) =>
      api<Reservation>("/reservations", { method: "POST", body, visitor }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["landing", "availability"] }),
  });
}
