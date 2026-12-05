import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { makeOrder } from "@/lib/test-data";

import { CartSheet } from "./cart-sheet";

function renderCart(draft: ReturnType<typeof makeOrder>, onSend = vi.fn()) {
  render(
    <CartSheet
      draft={draft}
      open
      onOpenChange={() => {}}
      sending={false}
      onRemove={() => {}}
      onSaveNote={() => {}}
      onSend={onSend}
    />,
  );
  return onSend;
}

describe("CartSheet", () => {
  it("sin platos explica cómo añadir y no deja enviar", async () => {
    renderCart(makeOrder({ items: [], total: 0 }));
    expect(await screen.findByText(/aún no añadiste platos/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /enviar a cocina/i })).not.toBeInTheDocument();
  });

  it("muestra los platos y envía el borrador", async () => {
    const onSend = renderCart(makeOrder({ status: "draft" }));
    await userEvent.click(await screen.findByRole("button", { name: /enviar a cocina/i }));
    expect(onSend).toHaveBeenCalledWith("o1", null);
  });

  it("envía la nota del pedido junto con el borrador", async () => {
    const onSend = renderCart(makeOrder({ status: "draft" }));
    await userEvent.type(await screen.findByLabelText(/nota para el pedido/i), " Todo junto ");
    await userEvent.click(screen.getByRole("button", { name: /enviar a cocina/i }));
    expect(onSend).toHaveBeenCalledWith("o1", "Todo junto");
  });
});
