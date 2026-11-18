import { RotateCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface ErrorStateProps {
  message?: string;
  onRetry: () => void;
}

export function ErrorState({
  message = "No se pudo cargar la información.",
  onRetry,
}: ErrorStateProps) {
  return (
    <Card role="alert" className="flex flex-col items-center gap-3 p-8 text-center">
      <TriangleAlert className="size-8 text-danger" />
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button variant="soft" onClick={onRetry}>
        <RotateCw />
        Reintentar
      </Button>
    </Card>
  );
}
