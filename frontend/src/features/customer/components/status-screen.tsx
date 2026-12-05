import type { ReactNode } from "react";

import { Fueguito, type FueguitoPose } from "@/components/brand/fueguito";
import { BrandLogo } from "@/components/layout/brand-logo";

interface StatusScreenProps {
  pose: FueguitoPose;
  title: string;
  description: string;
  action?: ReactNode;
}

export function StatusScreen({ pose, title, description, action }: StatusScreenProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas p-6 text-center">
      <BrandLogo className="h-6" />
      <Fueguito pose={pose} float className="h-40" />
      <div className="flex max-w-xs flex-col gap-2">
        <h1 className="text-xl font-extrabold text-ink">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </main>
  );
}
