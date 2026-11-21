import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { makeOrder } from "@/lib/test-data";

import { TicketCard } from "./ticket-card";

const now = Date.parse("2026-11-18T20:25:00Z");

describe("TicketCard", () => {
  it("muestra mesa, platos y espera", () => {
    render(<TicketCard order={makeOrder()} now={now} busy={false} onAdvance={() => {}} />);
    expect(screen.getByText("Mesa 4")).toBeInTheDocument();
    expect(screen.getByText(/Lomo saltado/)).toBeInTheDocument();
    expect(screen.getByText("25 min")).toBeInTheDocument();
  });

  it("muestra la foto del plato para reconocerlo de un vistazo", () => {
    const order = makeOrder();
    order.items[0] = { ...order.items[0], image_url: "https://img/lomo.jpg" };
    const { container } = render(
      <TicketCard order={order} now={now} busy={false} onAdvance={() => {}} />,
    );
    expect(container.querySelector("img")).toHaveAttribute("src", "https://img/lomo.jpg");
  });

  it("un pedido pendiente se empieza a preparar", async () => {
    const onAdvance = vi.fn();
    render(<TicketCard order={makeOrder()} now={now} busy={false} onAdvance={onAdvance} />);
    await userEvent.click(screen.getByRole("button", { name: "Empezar" }));
    expect(onAdvance).toHaveBeenCalledWith("preparing");
  });

  it("un pedido listo ya no tiene acción en cocina", () => {
    render(
      <TicketCard
        order={makeOrder({ status: "ready" })}
        now={now}
        busy={false}
        onAdvance={() => {}}
      />,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
