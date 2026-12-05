import { LogIn } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { Link } from "react-router";

import flame from "@/assets/brand/cocinia-flame.png";
import { Button } from "@/components/ui/button";

const LINKS = [
  ["#carta", "Carta"],
  ["#preguntas", "Preguntas"],
  ["#mesa", "Escanear"],
  ["#reservar", "Reservar"],
] as const;

export function LandingNav({ name, onReserve }: { name: string; onReserve: () => void }) {
  const { scrollY } = useScroll();
  // Al bajar, la barra gana fondo para leerse sobre las fotos
  const backdrop = useTransform(scrollY, [0, 120], [0, 1]);
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <motion.div
        style={{ opacity: backdrop }}
        className="absolute inset-0 border-b border-primary-foreground/10 bg-fire-night/85 backdrop-blur-md"
      />
      <nav className="relative mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 text-primary-foreground">
        <a href="#inicio" className="flex items-center gap-2 font-extrabold">
          <img src={flame} alt="" className="size-7" />
          <span className="truncate">{name}</span>
        </a>
        <div className="ml-auto hidden items-center gap-1 md:flex">
          {LINKS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-full px-3 py-2 text-sm font-semibold text-primary-foreground/80 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              {label}
            </a>
          ))}
        </div>
        <Button size="sm" onClick={onReserve} className="ml-auto md:ml-2">
          Reservar
        </Button>
        <Button
          asChild
          size="icon"
          variant="ghost"
          className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
        >
          <Link to="/staff" aria-label="Acceso del personal">
            <LogIn />
          </Link>
        </Button>
      </nav>
    </header>
  );
}
