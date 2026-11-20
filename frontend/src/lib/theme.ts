import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

// La misma clave la lee el script de index.html para pintar el tema antes de cargar React
const KEY = "cocinia:theme";
const listeners = new Set<() => void>();

function current(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Sin almacenamiento el tema solo dura esta visita
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, current, () => "light");
}
