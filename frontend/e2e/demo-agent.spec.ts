import { expect, test } from "@playwright/test";

import { floorList, kitchen, staffLogin, waiter } from "./helpers";

const qr = process.env.E2E_CUSTOMER_QR;

// Usa el LLM real: gasta cuota y depende del proveedor, por eso se activa a mano
test.skip(
  !process.env.E2E_AGENT || !qr || !waiter.email || !kitchen.email,
  "Define E2E_AGENT=1, E2E_CUSTOMER_QR, E2E_WAITER_* y E2E_KITCHEN_* (ver README)",
);
test.setTimeout(180_000);

test("demo completa: QR → chat → pedido → cocina → cuenta", async ({ browser }) => {
  const cook = await staffLogin(browser, kitchen);
  const mozo = await staffLogin(browser, waiter);
  await floorList(mozo);
  const guest = await (
    await browser.newContext({ viewport: { width: 390, height: 844 } })
  ).newPage();

  await guest.goto(`/r/demo/mesa/${qr}`);
  await expect(guest).toHaveURL(/\/r\/demo$/);
  const table = (await guest.getByText(/^Mesa \d+$/).textContent())!.trim();

  await guest.getByRole("button", { name: "Abrir el asistente" }).click();
  await guest
    .getByLabel("Mensaje para el asistente")
    .fill("Quiero 2 lomos saltados y una chicha morada. Eso es todo, envíalo a cocina.");
  await guest.getByRole("button", { name: "Enviar", exact: true }).click();
  await guest.getByRole("button", { name: "Confirmar pedido" }).click({ timeout: 90_000 });
  await expect(guest.getByText("Enviado a cocina ✓")).toBeVisible();
  await guest.keyboard.press("Escape");

  const ticket = cook.getByTestId("ticket").filter({ hasText: table });
  await expect(ticket.getByText("Lomo saltado")).toBeVisible();
  await ticket.getByRole("button", { name: "Empezar" }).click();
  await ticket.getByRole("button", { name: "Listo" }).click();

  const tracker = guest.getByRole("region", { name: "Tus pedidos" });
  await expect(tracker.locator("span.font-bold", { hasText: "Listo" })).toBeVisible({
    timeout: 20_000,
  });
  await guest.getByRole("button", { name: "Ver cuenta" }).click();
  await expect(guest.getByText(/96\.00/).last()).toBeVisible();
  await guest.getByRole("button", { name: "Pedir la cuenta" }).click();

  const card = mozo.getByRole("group", { name: table, exact: true });
  await expect(card.getByText("Pide la cuenta")).toBeVisible();
  await mozo.goto("/staff/orders");
  await mozo.getByRole("button", { name: "Servido" }).first().click();
  await floorList(mozo);
  await card.getByRole("button", { name: "Cuenta" }).click();
  await mozo.getByRole("dialog").getByRole("button", { name: "Cobrar y cerrar mesa" }).click();

  await guest.reload();
  await expect(guest.getByText("¡Gracias por tu visita!")).toBeVisible();
});
