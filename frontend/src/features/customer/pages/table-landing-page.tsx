import { QrCode } from "lucide-react";
import { useParams } from "react-router";

import { Card } from "@/components/ui/card";

export function TableLandingPage() {
  const { slug } = useParams();

  return (
    <div className="grid min-h-screen place-items-center bg-canvas p-6">
      <Card className="flex max-w-sm flex-col items-center gap-3 p-8 text-center">
        <QrCode className="size-10 text-primary" />
        <h1 className="text-lg font-extrabold text-ink">Bienvenido a {slug}</h1>
        <p className="text-sm text-muted-foreground">
          La carta y el asistente llegan en la Fase 4.
        </p>
      </Card>
    </div>
  );
}
