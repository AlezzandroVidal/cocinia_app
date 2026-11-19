import { CloudRain, Sun } from "lucide-react";

import { useWeather } from "@/features/reservations/api";

export function WeatherHint({ at }: { at: string | null }) {
  const weather = useWeather(at).data;
  if (!at || !weather) return null;
  if (!weather.available)
    return <p className="text-sm text-muted-foreground">Sin pronóstico para esa fecha.</p>;
  const rainy = weather.suggested_area === "indoor";
  const Icon = rainy ? CloudRain : Sun;
  return (
    <p className="flex items-center gap-2 rounded-md bg-muted p-3 text-sm text-ink">
      <Icon className="size-4 shrink-0 text-primary-600" />
      {weather.temperature}°C, {weather.summary}, {weather.rain_probability}% de lluvia.{" "}
      {rainy ? "Mejor el salón." : "Buen momento para la terraza."}
    </p>
  );
}
