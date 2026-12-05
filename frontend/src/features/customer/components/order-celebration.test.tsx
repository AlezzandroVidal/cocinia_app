import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { OrderCelebration } from "./order-celebration";

function renderCelebration() {
  const props = { onClose: vi.fn(), onOrderMore: vi.fn(), onChat: vi.fn() };
  const lines = [
    { name: "Lomo saltado", quantity: 2 },
    { name: "Chicha morada", quantity: 1 },
  ];
  render(<OrderCelebration order={{ lines }} {...props} />);
  return props;
}

describe("OrderCelebration", () => {
  it("confirma el pedido con lo enviado y ofrece seguir pidiendo", async () => {
    const props = renderCelebration();
    expect(screen.getByRole("heading", { name: "¡Tu pedido está tomado!" })).toBeInTheDocument();
    expect(screen.getByText("Lomo saltado")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Pedir algo más" }));
    expect(props.onOrderMore).toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Hablar con Fueguito" }));
    expect(props.onChat).toHaveBeenCalled();
  });

  it("vuelve a la carta al cerrarse", async () => {
    const props = renderCelebration();
    await userEvent.click(screen.getByRole("button", { name: "Volver a la carta" }));
    expect(props.onClose).toHaveBeenCalled();
  });

  it("no se muestra sin pedido", () => {
    render(
      <OrderCelebration order={null} onClose={() => {}} onOrderMore={() => {}} onChat={() => {}} />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
