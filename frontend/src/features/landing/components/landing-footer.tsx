import { BrandLogo } from "@/components/layout/brand-logo";
import { DAYS, parseHours } from "@/features/admin/lib/opening-hours";

import type { PublicRestaurant } from "../api";

export function LandingFooter({ restaurant }: { restaurant?: PublicRestaurant }) {
  const hours = restaurant ? parseHours(restaurant.opening_hours) : null;
  return (
    <footer className="bg-ink py-14 text-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 md:grid-cols-3">
        <div className="flex flex-col gap-3">
          <span className="text-2xl font-extrabold">{restaurant?.name ?? "Cocinia"}</span>
          <p className="text-sm text-background/70">
            Cocina peruana con reservas, carta y pedidos en línea.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <span className="font-bold">Horario</span>
          {hours && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm text-background/70">
              {DAYS.map(([day, label]) => (
                <div key={day} className="contents">
                  <dt>{label}</dt>
                  <dd>
                    {hours[day].closed ? "Cerrado" : `${hours[day].open} – ${hours[day].close}`}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="flex flex-col gap-3 text-sm text-background/70">
          <span className="font-bold text-background">Funciona con</span>
          <BrandLogo className="h-8 self-start" />
          <p className="text-xs">
            Fotos: «Anticuchos on the grill», Ricardo Diaz, y «Lima, Peru at Night», adpowers, ambas
            CC BY 2.0 en Wikimedia Commons. Platos: ver créditos del proyecto.
          </p>
        </div>
      </div>
    </footer>
  );
}
