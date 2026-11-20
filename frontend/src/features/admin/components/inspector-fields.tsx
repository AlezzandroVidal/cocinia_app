import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

export function Pills<T extends string>(props: {
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div className="scrollbar-none flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border bg-muted p-1">
      {props.options.map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={props.value === value}
          onClick={() => props.onChange(value)}
          className={cn(
            "min-h-8 shrink-0 rounded-full px-3 text-sm font-semibold whitespace-nowrap text-muted-foreground",
            props.value === value && "bg-background text-primary-600 shadow-card",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
