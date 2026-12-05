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
    expect(onSend).toHaveBeenCalledWith("o1");
  });
});
