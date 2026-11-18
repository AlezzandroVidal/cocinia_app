import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { OrderPanel } from "./order-panel";

const lines = [{ id: "a", name: "Lomo saltado", price: 42, quantity: 2 }];

describe("OrderPanel", () => {
  it("muestra líneas y total", () => {
    render(<OrderPanel tableNumber={4} lines={lines} onRemove={() => {}} onSend={() => {}} />);
    expect(screen.getByText("Lomo saltado")).toBeInTheDocument();
    expect(screen.getByText(/84\.00/, { selector: "span.text-xl" })).toBeInTheDocument();
  });

  it("deshabilita el envío sin platos", () => {
    render(<OrderPanel tableNumber={4} lines={[]} onRemove={() => {}} onSend={() => {}} />);
    expect(screen.getByRole("button", { name: /enviar a cocina/i })).toBeDisabled();
  });

  it("llama a onRemove al quitar una línea", async () => {
    const onRemove = vi.fn();
    render(<OrderPanel tableNumber={4} lines={lines} onRemove={onRemove} onSend={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: /quitar lomo saltado/i }));
    expect(onRemove).toHaveBeenCalledWith("a");
  });
});
