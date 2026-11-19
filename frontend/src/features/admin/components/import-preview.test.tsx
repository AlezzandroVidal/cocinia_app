import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import type { ImportedItem } from "@/features/admin/api-operator";

import { ImportPreview } from "./import-preview";

const ITEMS: ImportedItem[] = [
  {
    name: "Papa a la huancaína",
    category: "Entradas",
    price: 18.5,
    description: "",
    ingredients: [],
    allergens: ["lacteos"],
  },
  {
    name: "Lomo saltado",
    category: "Platos",
    price: 42,
    description: "",
    ingredients: [],
    allergens: [],
  },
];

function Harness({ onChange }: { onChange: (items: ImportedItem[]) => void }) {
  const [items, setItems] = useState(ITEMS);
  return (
    <ImportPreview
      items={items}
      onChange={(next) => {
        setItems(next);
        onChange(next);
      }}
    />
  );
}

describe("ImportPreview", () => {
  it("permite corregir el precio y quitar platos antes de guardar", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    expect(screen.getByText("Lácteos")).toBeInTheDocument();
    const price = screen.getByLabelText("Precio de Lomo saltado");
    await userEvent.clear(price);
    await userEvent.type(price, "45");
    await userEvent.click(screen.getByRole("button", { name: "Quitar Papa a la huancaína" }));
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ name: "Lomo saltado", price: 45 }),
    ]);
  });
});
