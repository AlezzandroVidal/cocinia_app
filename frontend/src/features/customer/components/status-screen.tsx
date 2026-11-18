import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import logo from "@/assets/brand/cocinia-logo-dark.png";

interface StatusScreenProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function StatusScreen({ icon: Icon, title, description, action }: StatusScreenProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas p-6 text-center">
      <img src={logo} alt="Cocinia" className="h-6 w-auto" />
      <div className="grid size-16 place-items-center rounded-full bg-primary-50 text-primary-600">
        <Icon className="size-8" />
      </div>
      <div className="flex max-w-xs flex-col gap-2">
        <h1 className="text-xl font-extrabold text-ink">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </main>
  );
}
