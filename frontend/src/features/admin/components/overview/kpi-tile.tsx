import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface KpiTileProps {
  icon: LucideIcon;
  label: string;
  value?: string;
  hint?: string;
  to?: string;
}

export function KpiTile({ icon: Icon, label, value, hint, to }: KpiTileProps) {
  const body = (
    <Card className="flex h-full items-start gap-4 p-5 transition-transform duration-200 ease-out-strong hover:-translate-y-0.5">
      <div className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-600">
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <div className="text-sm text-muted-foreground">{label}</div>
        {value === undefined ? (
          <Skeleton className="mt-1 h-8 w-20" />
        ) : (
          <div className="text-2xl font-extrabold tracking-tight text-ink">{value}</div>
        )}
        {hint && <div className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</div>}
      </div>
    </Card>
  );
  if (!to) return body;
  return (
    <Link
      to={to}
      className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      {body}
    </Link>
  );
}
