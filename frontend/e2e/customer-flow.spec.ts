import { expect, test } from "@playwright/test";

import { closeTable, floorList, kitchen, markServed, staffLogin, waiter } from "./helpers";

const qr = process.env.E2E_CUSTOMER_QR;

test.skip(
  !qr || !waiter.email || !kitchen.email,
  "Define E2E_CUSTOMER_QR, E2E_WAITER_* y E2E_KITCHEN_* (ver README)",
);

test("el comensal pide desde el QR, sigue su pedido y pide la cuenta", async ({ browser }) => {
  const cook = await staffLogin(browser, kitchen);
  const mozo = await staffLogin(browser, waiter);
  await floorList(mozo);
  const guest = await (
    await browser.newContext({ viewport: { width: 390, height: 844 } })
  ).newPage();

  await guest.goto(`/r/demo/mesa/${qr}`);
  await expect(guest).toHaveURL(/\/r\/demo$/);
  await guest.getByRole("button", { name: /^Ceviche clásico/ }).click();
  await guest.getByLabel("Nota para cocina").fill("poco ají");
  await guest.getByRole("button", { name: /Añadir ·/ }).click();
  await guest.getByRole("button", { name: "Ver pedido, 1 plato" }).click();
  await guest.getByRole("button", { name: /Enviar a cocina/ }).click();
  await expect(guest.getByRole("heading", { name: "¡Tu pedido está tomado!" })).toBeVisible();
  await guest.getByRole("button", { name: "Volver a la carta" }).click();
  await expect(guest.getByRole("region", { name: "Tus pedidos" })).toBeVisible();

  const ticket = cook.getByTestId("ticket").filter({ hasText: "poco ají" });
  await ticket.getByRole("button", { name: "Empezar" }).click();
  await ticket.getByRole("button", { name: "Listo" }).click();

  const tracker = guest.getByRole("region", { name: "Tus pedidos" });
  await expect(tracker.locator("span.font-bold", { hasText: "Listo" })).toBeVisible({
    timeout: 20_000,
  });

  await guest.getByRole("button", { name: "Ver cuenta" }).click();
  await expect(guest.getByText(/38\.00/).last()).toBeVisible();
  await guest.getByRole("button", { name: "Pedir la cuenta" }).click();

  const card = mozo
    .getByRole("group", { name: /^Mesa \d+$/ })
    .filter({ hasText: "Pide la cuenta" });
  await expect(card).toBeVisible();
  await mozo.goto("/staff/orders");
  await markServed(mozo);
  await floorList(mozo);
  await card.getByRole("button", { name: "Cuenta" }).click();
  await closeTable(mozo);

  await guest.reload();
  await expect(guest.getByText("¡Gracias por tu visita!")).toBeVisible();
});
