import { notifications } from "./notifications";

describe("notifications", () => {
  beforeEach(() => notifications.clear());

  it("la más reciente va primero y empieza sin leer", () => {
    notifications.push("call", "Mesa 1 llama al mozo");
    notifications.push("bill", "Mesa 2 pide la cuenta");
    const [first, second] = notifications.snapshot();
    expect(first.title).toBe("Mesa 2 pide la cuenta");
    expect(second.read).toBe(false);
  });

  it("marca todas como leídas y limita el historial", () => {
    for (let i = 0; i < 40; i++) notifications.push("order", `Pedido ${i}`);
    notifications.markAllRead();
    expect(notifications.snapshot()).toHaveLength(30);
    expect(notifications.snapshot().every((n) => n.read)).toBe(true);
  });
});
