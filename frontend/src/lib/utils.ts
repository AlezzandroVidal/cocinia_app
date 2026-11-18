import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export function formatPrice(value: number) {
  return currency.format(value);
}
