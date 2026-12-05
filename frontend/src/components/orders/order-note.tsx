import { MessageSquareText } from "lucide-react";

import { cn } from "@/lib/utils";

// Petición del comensal para todo el pedido; destaca para que nadie la pase por alto
export function OrderNote({ note, className }: { note: string | null; className?: string }) {
  if (!note) return null;
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-md bg-primary-50 px-3 py-2 text-sm font-medium text-primary-700",
        className,
      )}
    >
      <MessageSquareText className="mt-0.5 size-4 shrink-0" aria-label="Nota del pedido" />
      {note}
    </p>
  );
}
