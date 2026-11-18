import { Check } from "lucide-react";

import { Card } from "@/components/ui/card";
import { STEPS, stepIndex } from "@/features/customer/lib/order-steps";
import type { Order } from "@/lib/resources/orders";
import { cn } from "@/lib/utils";

export function OrdersTracker({ orders }: { orders: Order[] }) {
  const visible = orders.filter((order) => stepIndex(order.status) >= 0);
  if (!visible.length) return null;

  return (
    <section className="flex flex-col gap-3" aria-label="Tus pedidos">
      <h2 className="font-bold text-ink">Tus pedidos</h2>
      {visible.map((order) => {
        const current = stepIndex(order.status);
        return (
          <Card key={order.id} className="flex flex-col gap-3 p-4">
            <p className="text-sm text-muted-foreground">
              {order.items.map((i) => `${i.quantity} × ${i.name}`).join(" · ")}
            </p>
            <ol className="grid grid-cols-4 gap-1">
              {STEPS.map((step, index) => (
                <li key={step.status} className="flex flex-col items-center gap-1 text-center">
                  <span
                    className={cn(
                      "grid size-7 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground",
                      index <= current && "bg-primary text-primary-foreground",
                      index === current && "ring-4 ring-primary-100",
                    )}
                  >
                    {index < current ? <Check className="size-4" /> : index + 1}
                  </span>
                  <span
                    className={cn(
                      "text-xs",
                      index === current ? "font-bold text-ink" : "text-muted-foreground",
                    )}
                  >
                    {step.label}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        );
      })}
    </section>
  );
}
