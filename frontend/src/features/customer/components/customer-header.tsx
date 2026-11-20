import { Clock } from "lucide-react";

import flame from "@/assets/brand/cocinia-flame.png";
import { ThemeToggle } from "@/components/layout/theme-toggle";

interface CustomerHeaderProps {
  restaurantName: string;
  tableNumber: number;
  isOpen: boolean | undefined;
}

export function CustomerHeader({ restaurantName, tableNumber, isOpen }: CustomerHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <img src={flame} alt="" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-extrabold text-ink">{restaurantName}</h1>
          <p className="text-sm text-muted-foreground">Mesa {tableNumber}</p>
        </div>
        <ThemeToggle />
      </div>
      {isOpen === false && (
        <p className="flex items-center gap-2 rounded-md bg-primary-50 p-3 text-sm font-medium text-primary-600">
          <Clock className="size-4 shrink-0" />
          Ya cerramos la cocina por hoy, pero puedes revisar tu cuenta o llamar al mozo.
        </p>
      )}
    </header>
  );
}
