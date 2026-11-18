import { useState } from "react";
import { toast } from "sonner";

import { CategoryChips } from "@/features/waiter/components/category-chips";
import { OrderPanel } from "@/features/waiter/components/order-panel";
import { ProductCard } from "@/features/waiter/components/product-card";
import type { OrderLine } from "@/features/waiter/lib/totals";
import { CATEGORIES, PRODUCTS } from "@/features/waiter/mock";

export function TakeOrderPage() {
  const [category, setCategory] = useState("all");
  const [lines, setLines] = useState<OrderLine[]>([]);

  const products = PRODUCTS.filter((p) => category === "all" || p.category === category);

  const add = (id: string) => {
    const product = PRODUCTS.find((p) => p.id === id);
    if (!product) return;
    setLines((current) =>
      current.some((l) => l.id === id)
        ? current.map((l) => (l.id === id ? { ...l, quantity: l.quantity + 1 } : l))
        : [...current, { id, name: product.name, price: product.price, quantity: 1 }],
    );
  };

  const send = () => {
    setLines([]);
    toast.success("Pedido enviado a cocina");
  };

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <section className="@container flex min-w-0 flex-1 flex-col gap-5">
        <h1 className="text-xl font-extrabold text-ink">Categorías</h1>
        <CategoryChips categories={CATEGORIES} value={category} onChange={setCategory} />
        <h2 className="font-bold text-ink">Nuestras sugerencias</h2>
        <div className="grid grid-cols-2 gap-4 @lg:grid-cols-3 @3xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              name={product.name}
              price={product.price}
              onAdd={() => add(product.id)}
            />
          ))}
        </div>
      </section>
      <OrderPanel
        tableNumber={4}
        lines={lines}
        onRemove={(id) => setLines((current) => current.filter((l) => l.id !== id))}
        onSend={send}
      />
    </div>
  );
}
