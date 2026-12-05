import { motion } from "motion/react";
import { Link, useLocation } from "react-router";

import { Fueguito } from "@/components/brand/fueguito";

// En el asistente ya está a la vista y en la pantalla de turnos (TV) estorbaría
const HIDDEN_ON = ["/staff/assistant", "/staff/board"];

export function FueguitoFab() {
  const { pathname } = useLocation();
  if (HIDDEN_ON.some((path) => pathname.startsWith(path))) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
      className="group fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex items-end gap-2 lg:right-6 lg:bottom-6"
    >
      <span className="mb-3 hidden origin-bottom-right scale-95 rounded-lg rounded-br-sm bg-card px-3 py-2 text-sm font-semibold text-ink opacity-0 shadow-card transition-[opacity,transform] duration-200 ease-out-strong group-hover:scale-100 group-hover:opacity-100 sm:block">
        ¿Te ayudo con algo?
      </span>
      <Link
        to="/staff/assistant"
        aria-label="Abrir a Fueguito, el asistente"
        className="grid size-16 place-items-center rounded-full border bg-card shadow-card transition-transform duration-150 ease-out-strong hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]"
      >
        <Fueguito pose="headset" float className="h-12 w-auto" />
      </Link>
    </motion.div>
  );
}
