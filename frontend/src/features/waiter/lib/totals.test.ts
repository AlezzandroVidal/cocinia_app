import { computeTotals } from "./totals";

const lines = [
  { id: "a", name: "Lomo saltado", price: 42, quantity: 2 },
  { id: "b", name: "Chicha morada", price: 12, quantity: 1 },
];

describe("computeTotals", () => {
  it("suma líneas por cantidad", () => {
    expect(computeTotals(lines).subtotal).toBe(96);
  });

  it("aplica el descuento", () => {
    expect(computeTotals(lines, 0.1)).toEqual({ subtotal: 96, discount: 9.6, total: 86.4 });
  });

  it("devuelve cero con pedido vacío", () => {
    expect(computeTotals([]).total).toBe(0);
  });
});
