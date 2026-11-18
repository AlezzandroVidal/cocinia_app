export interface OrderLine {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export function computeTotals(lines: OrderLine[], discountRate = 0) {
  const subtotal = round2(lines.reduce((sum, line) => sum + line.price * line.quantity, 0));
  const discount = round2(subtotal * discountRate);
  return { subtotal, discount, total: round2(subtotal - discount) };
}
