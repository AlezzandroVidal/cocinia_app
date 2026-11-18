import { ArrowRight } from "lucide-react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function DashboardPage() {
  return (
    <Card className="flex max-w-xl flex-col items-start gap-4 p-6">
      <h1 className="text-xl font-extrabold text-ink">Panel de Cocinia</h1>
      <p className="text-muted-foreground">
        Base del proyecto lista. Sigue el plan en <code>docs/phases</code> para construir cada
        módulo.
      </p>
      <Button asChild>
        <Link to="/staff/pos">
          Ver pantalla de pedido
          <ArrowRight />
        </Link>
      </Button>
    </Card>
  );
}
