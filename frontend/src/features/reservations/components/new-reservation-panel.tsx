import { CalendarPlus } from "lucide-react";
import { useState } from "react";

import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAvailability, useCreateReservation } from "@/features/reservations/api";
import { WeatherHint } from "@/features/reservations/components/weather-hint";
import { AREA_LABEL, localDay } from "@/features/reservations/lib/dates";
import { cn } from "@/lib/utils";

type AreaChoice = keyof typeof AREA_LABEL;

export function NewReservationPanel({ defaultDay }: { defaultDay: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [party, setParty] = useState(2);
  const [day, setDay] = useState(defaultDay);
  const [area, setArea] = useState<AreaChoice>("any");
  const [time, setTime] = useState<string | null>(null);
  const slots = useAvailability(day, party).data?.slots ?? [];
  const create = useCreateReservation();
  const fits = (slot: (typeof slots)[number]) =>
    area === "any" ? slot.indoor || slot.terrace : slot[area];

  const submit = () =>
    create.mutate(
      {
        guest_name: name.trim(),
        email: email.trim() || null,
        party_size: party,
        starts_at: `${day}T${time}:00`,
        area,
      },
      {
        onSuccess: () => {
          setOpen(false);
          setName("");
          setEmail("");
          setTime(null);
        },
      },
    );

  return (
    <SidePanel
      wide
      open={open}
      onOpenChange={setOpen}
      title="Nueva reserva"
      description="Asignamos la mesa más adecuada que esté libre en ese horario."
      trigger={
        <Button className="min-h-11">
          <CalendarPlus />
          Nueva reserva
        </Button>
      }
      footer={
        <Button
          size="lg"
          disabled={!time || name.trim().length < 2 || create.isPending}
          onClick={submit}
        >
          Reservar {time ? `a las ${time}` : ""}
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 flex flex-col gap-2">
            <Label htmlFor="r-name">Nombre</Label>
            <Input id="r-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="col-span-2 flex flex-col gap-2">
            <Label htmlFor="r-email">Correo (para la confirmación)</Label>
            <Input
              id="r-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="r-party">Personas</Label>
            <Input
              id="r-party"
              type="number"
              min={1}
              max={20}
              value={party}
              onChange={(e) => {
                setParty(e.target.valueAsNumber || 1);
                setTime(null);
              }}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="r-day">Fecha</Label>
            <Input
              id="r-day"
              type="date"
              min={localDay()}
              value={day}
              onChange={(e) => {
                setDay(e.target.value);
                setTime(null);
              }}
            />
          </div>
          <div className="col-span-2 flex flex-col gap-2">
            <Label>Zona</Label>
            <Select
              value={area}
              onValueChange={(v) => {
                setArea(v as AreaChoice);
                setTime(null);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(AREA_LABEL) as AreaChoice[]).map((a) => (
                  <SelectItem key={a} value={a}>
                    {AREA_LABEL[a]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label>Hora</Label>
          {slots.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay horarios ese día (cerrado o ya pasó).
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-2" role="group" aria-label="Horarios">
              {slots.map((slot) => (
                <button
                  key={slot.time}
                  type="button"
                  disabled={!fits(slot)}
                  aria-pressed={time === slot.time}
                  onClick={() => setTime(slot.time)}
                  className={cn(
                    "min-h-11 rounded-md border bg-card text-sm font-semibold transition-colors disabled:opacity-40",
                    time === slot.time && "border-primary bg-primary-50 text-primary-600",
                  )}
                >
                  {slot.time}
                </button>
              ))}
            </div>
          )}
        </div>
        <WeatherHint at={time ? `${day}T${time}:00` : null} />
      </div>
    </SidePanel>
  );
}
