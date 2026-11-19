import { useMutation } from "@tanstack/react-query";
import { Check, Copy, LoaderCircle, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { ChatAction } from "@/lib/agent/chat-state";
import { api } from "@/lib/api";

interface ConfirmActionCardProps {
  action: ChatAction;
  onDone: () => void;
}

export function ConfirmActionCard({ action, onDone }: ConfirmActionCardProps) {
  const run = useMutation({
    mutationFn: () =>
      api<{ temporary_password?: string }>(action.path, {
        method: action.method,
        body: action.body ?? undefined,
      }),
    onSuccess: onDone,
    onError: (error) => toast.error(error.message),
  });
  const password = run.data?.temporary_password;

  return (
    <div className="flex w-full flex-col gap-3 rounded-md border border-primary bg-primary-50 p-3">
      <div className="flex items-start gap-2">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary-600" />
        <div className="text-sm">
          <div className="font-bold text-ink">{action.title}</div>
          {action.description && <div className="text-muted-foreground">{action.description}</div>}
        </div>
      </div>
      {run.isSuccess ? (
        <div className="flex flex-col gap-2 text-sm">
          <span className="flex items-center gap-1 font-semibold text-success">
            <Check className="size-4" />
            Hecho
          </span>
          {password && (
            <div className="flex items-center gap-2 rounded-md bg-card p-2">
              <span>
                Contraseña temporal: <code className="font-bold">{password}</code>
              </span>
              <Button
                size="icon"
                variant="ghost"
                className="size-9"
                aria-label="Copiar contraseña"
                onClick={() =>
                  navigator.clipboard.writeText(password).then(() => toast.success("Copiada"))
                }
              >
                <Copy />
              </Button>
            </div>
          )}
          {password && (
            <span className="text-xs text-muted-foreground">Solo se muestra una vez.</span>
          )}
        </div>
      ) : (
        <Button disabled={run.isPending} onClick={() => run.mutate()}>
          {run.isPending && <LoaderCircle className="animate-spin" />}
          Confirmar
        </Button>
      )}
    </div>
  );
}
