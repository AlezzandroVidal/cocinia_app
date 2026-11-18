import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdateRestaurant, type Restaurant } from "@/features/admin/api";
import { HoursEditor } from "@/features/admin/components/hours-editor";
import { parseHours, serializeHours } from "@/features/admin/lib/opening-hours";

const toPercent = (rate: number) => Math.round(rate * 10000) / 100;

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export function SettingsForm({ restaurant }: { restaurant: Restaurant }) {
  const update = useUpdateRestaurant(restaurant.id);
  const [name, setName] = useState(restaurant.name);
  const [city, setCity] = useState(restaurant.city ?? "");
  const [tax, setTax] = useState(toPercent(restaurant.tax_rate));
  const [service, setService] = useState(toPercent(restaurant.service_rate));
  const [latitude, setLatitude] = useState(restaurant.latitude?.toString() ?? "");
  const [longitude, setLongitude] = useState(restaurant.longitude?.toString() ?? "");
  const [hours, setHours] = useState(parseHours(restaurant.opening_hours));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    update.mutate({
      name: name.trim(),
      city: city.trim() || null,
      tax_rate: tax / 100,
      service_rate: service / 100,
      latitude: latitude ? Number(latitude) : null,
      longitude: longitude ? Number(longitude) : null,
      opening_hours: serializeHours(hours),
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-4 xl:grid-cols-2">
      <Card className="flex flex-col gap-4 p-5">
        <h2 className="font-bold text-ink">Datos del local</h2>
        <Field id="name" label="Nombre">
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="city" label="Ciudad">
          <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id="tax" label="IGV (%)">
            <Input
              id="tax"
              type="number"
              step="0.01"
              min={0}
              max={100}
              value={tax}
              onChange={(e) => setTax(e.target.valueAsNumber)}
            />
          </Field>
          <Field id="service" label="Servicio (%)">
            <Input
              id="service"
              type="number"
              step="0.01"
              min={0}
              max={100}
              value={service}
              onChange={(e) => setService(e.target.valueAsNumber)}
            />
          </Field>
          <Field id="lat" label="Latitud">
            <Input
              id="lat"
              inputMode="decimal"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
            />
          </Field>
          <Field id="lon" label="Longitud">
            <Input
              id="lon"
              inputMode="decimal"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
            />
          </Field>
        </div>
        <p className="text-xs text-muted-foreground">
          La ubicación permite al agente consultar el clima para sugerir terraza o salón.
        </p>
      </Card>
      <Card className="flex flex-col gap-4 p-5">
        <h2 className="font-bold text-ink">Horario de atención</h2>
        <HoursEditor value={hours} onChange={setHours} />
      </Card>
      <div className="xl:col-span-2">
        <Button type="submit" size="lg" disabled={update.isPending || !name.trim()}>
          Guardar ajustes
        </Button>
      </div>
    </form>
  );
}
