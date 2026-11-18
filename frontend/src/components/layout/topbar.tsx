import { Bell, Search, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Topbar() {
  return (
    <header className="flex items-center gap-2 sm:gap-4">
      <div className="relative max-w-md flex-1">
        <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-10" placeholder="Buscar plato, ingrediente…" />
      </div>
      <Button variant="soft">
        <Sparkles />
        Asistente
      </Button>
      <Button variant="outline" size="icon" aria-label="Notificaciones">
        <Bell />
      </Button>
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-full bg-primary-100 font-bold text-primary-700">
          A
        </div>
        <div className="hidden text-sm leading-tight sm:block">
          <div className="text-muted-foreground">Hola,</div>
          <div className="font-bold text-ink">Administrador</div>
        </div>
      </div>
    </header>
  );
}
