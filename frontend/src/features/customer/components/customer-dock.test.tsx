import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { CustomerDock } from "./customer-dock";

function renderDock(count: number, showAssistant = true) {
  const props = { onOpenAssistant: vi.fn(), onOpenCart: vi.fn() };
  render(<CustomerDock summary={{ count, total: 54 }} showAssistant={showAssistant} {...props} />);
  return props;
}

describe("CustomerDock", () => {
  it("sin pedido ofrece solo el asistente", async () => {
    const props = renderDock(0);
    expect(screen.queryByRole("button", { name: /ver pedido/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Abrir el asistente" }));
    expect(props.onOpenAssistant).toHaveBeenCalled();
  });

  it("con pedido muestra cantidad y total", async () => {
    const props = renderDock(3);
    const cart = screen.getByRole("button", { name: "Ver pedido, 3 platos" });
    expect(cart).toHaveTextContent("S/ 54.00");
    await userEvent.click(cart);
    expect(props.onOpenCart).toHaveBeenCalled();
  });

  it("en pantallas grandes sin pedido no muestra nada", () => {
    const { container } = render(
      <CustomerDock
        summary={{ count: 0, total: 0 }}
        showAssistant={false}
        onOpenAssistant={() => {}}
        onOpenCart={() => {}}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
