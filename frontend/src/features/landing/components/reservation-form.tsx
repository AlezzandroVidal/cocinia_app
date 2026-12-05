import { Minus, Plus, Sun, Umbrella } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { AREA_LABEL } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { useLandingAvailability, type ReservationInput } from "../api";
import { nextDays } from "../lib/next-days";

type Area = keyof typeof AREA_LABEL;
const DAYS = nextDays(14);
const chip = (on: boolean) =>
  cn(
    "min-h-11 rounded-md border px-3 text-sm font-bold transition-colors active:scale-[0.97]",
    on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary",
  );

interface ReservationFormProps {
  visitor?: string;
  busy: boolean;
  error?: string;
  onSubmit: (body: ReservationInput) => void;
}

export function ReservationForm({ visitor, busy, error, onSubmit }: ReservationFormProps) {
  const [day, setDay] = useState(DAYS[0].iso);
  const [party, setParty] = useState(2);
  const [area, setArea] = useState<Area>("any");
  const [time, setTime] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", notes: "" });
  const availability = useLandingAvailability(visitor, day, party);
  const slots = (availability.data?.slots ?? []).filter((s) =>
    area === "any" ? s.indoor || s.terrace : s[area],
  );
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
  });
  const ready = time && form.name.trim().length >= 2;
  const chosen = DAYS.find((d) => d.iso === day) ?? DAYS[0];

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        onSubmit({
          guest_name: form.name.trim(),
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          notes: form.notes.trim() || null,
          party_size: party,
          starts_at: `${day}T${time}:00`,
          area,
        });
      }}
    >
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 text-sm font-bold text-ink">¿Qué día?</legend>
        <div className="scrollbar-none -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
          {DAYS.map((d) => (
            <button
              key={d.iso}
              type="button"
              onClick={() => (setDay(d.iso), setTime(null))}
              className={cn(
                chip(d.iso === day),
                "flex w-16 shrink-0 snap-start flex-col items-center py-2",
              )}
            >
              <span className="text-xs font-semibold capitalize opacity-80">{d.weekday}</span>
              <span className="text-xl font-extrabold">{d.day}</span>
              <span className="text-xs capitalize opacity-80">{d.month}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-ink">Personas</span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Una persona menos"
              disabled={party <= 1}
              onClick={() => (setParty(party - 1), setTime(null))}
            >
              <Minus />
            </Button>
            <span
              className="w-8 text-center text-2xl font-extrabold tabular-nums"
              aria-live="polite"
            >
              {party}
            </span>
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Una persona más"
              disabled={party >= 20}
              onClick={() => (setParty(party + 1), setTime(null))}
            >
              <Plus />
            </Button>
          </div>
        </div>
        <div className="flex gap-2" role="radiogroup" aria-label="Zona">
          {(Object.keys(AREA_LABEL) as Area[]).map((key) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={area === key}
              onClick={() => (setArea(key), setTime(null))}
              className={chip(area === key)}
            >
              {key === "terrace" ? (
                <Sun className="mr-1 inline size-4" />
              ) : key === "indoor" ? (
                <Umbrella className="mr-1 inline size-4" />
              ) : null}
              {AREA_LABEL[key]}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 text-sm font-bold text-ink">¿A qué hora?</legend>
        {availability.isPending ? (
          <Skeleton className="h-11 rounded-md" />
        ) : slots.length === 0 ? (
          <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
            No quedan mesas ese día para {party}. Prueba otro día o pregúntale a Fueguito.
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {slots.map((s) => (
              <button
                key={s.time}
                type="button"
                onClick={() => setTime(s.time)}
                className={chip(s.time === time)}
              >
                {s.time}
              </button>
            ))}
          </div>
        )}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="l-name">Nombre</Label>
          <Input id="l-name" autoComplete="name" required minLength={2} {...field("name")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="l-phone">Celular (opcional)</Label>
          <Input
            id="l-phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            pattern="\+?[0-9 ]{6,20}"
            {...field("phone")}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="l-email">Correo (te llega la confirmación)</Label>
          <Input id="l-email" type="email" autoComplete="email" {...field("email")} />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="l-notes">¿Algo que debamos saber?</Label>
          <Textarea
            id="l-notes"
            rows={2}
            maxLength={300}
            placeholder="Cumpleaños, silla para bebé, alergias…"
            {...field("notes")}
          />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md bg-primary-50 p-3 text-sm font-semibold text-primary-700"
        >
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={!ready || busy} className="active:scale-[0.97]">
        {busy
          ? "Reservando…"
          : time
            ? `Reservar ${chosen.weekday.toLowerCase()} ${chosen.day} a las ${time}`
            : "Elige una hora"}
      </Button>
    </form>
  );
}
