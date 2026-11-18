import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { makeOrder } from "@/lib/test-data";

import { OrderPanel } from "./order-panel";

const draft = makeOrder({ status: "draft" });

function renderPanel(props: Partial<Parameters<typeof OrderPanel>[0]> = {}) {
  const handlers = { onRemove: vi.fn(), onSend: vi.fn() };
  render(<OrderPanel tableNumber={4} order={draft} sending={false} {...handlers} {...props} />);
  return handlers;
}

describe("OrderPanel", () => {
  it("muestra líneas y el total que calcula la API", () => {
    renderPanel();
    expect(screen.getByText("Lomo saltado")).toBeInTheDocument();
    expect(screen.getByTestId("order-total")).toHaveTextContent("84.00");
  });

  it("deshabilita el envío sin platos o mientras envía", () => {
    renderPanel({ order: null });
    expect(screen.getByRole("button", { name: /enviar a cocina/i })).toBeDisabled();
  });

  it("envía el pedido y quita líneas", async () => {
    const { onRemove, onSend } = renderPanel();
    await userEvent.click(screen.getByRole("button", { name: /quitar lomo saltado/i }));
    await userEvent.click(screen.getByRole("button", { name: /enviar a cocina/i }));
    expect(onRemove).toHaveBeenCalledWith("l1");
    expect(onSend).toHaveBeenCalledWith("o1");
  });
});
