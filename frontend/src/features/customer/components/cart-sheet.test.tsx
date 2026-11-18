import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { makeOrder } from "@/lib/test-data";

import { CartSheet } from "./cart-sheet";

describe("CartSheet", () => {
  it("no se muestra sin platos", () => {
    render(
      <CartSheet
        draft={makeOrder({ items: [], total: 0 })}
        sending={false}
        onRemove={() => {}}
        onSend={() => {}}
      />,
    );
    expect(screen.queryByRole("button", { name: /ver pedido/i })).not.toBeInTheDocument();
  });

  it("muestra cantidad y total, y envía el borrador", async () => {
    const onSend = vi.fn();
    render(
      <CartSheet
        draft={makeOrder({ status: "draft" })}
        sending={false}
        onRemove={() => {}}
        onSend={onSend}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /ver pedido · 2/i }));
    await userEvent.click(await screen.findByRole("button", { name: /enviar a cocina/i }));
    expect(onSend).toHaveBeenCalledWith("o1");
  });
});
