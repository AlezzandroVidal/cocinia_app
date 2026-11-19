import { expect, test } from "@playwright/test";

import { floorList, kitchen, staffLogin, waiter } from "./helpers";

const TABLE = "Mesa 5";

test.skip(!waiter.email || !kitchen.email, "Define E2E_WAITER_* y E2E_KITCHEN_* (ver README)");

test("mozo envía un pedido, cocina lo prepara en vivo y el mozo cobra", async ({ browser }) => {
  const cook = await staffLogin(browser, kitchen);
  const mozo = await staffLogin(browser, waiter);
  await floorList(mozo);

  const card = mozo.getByRole("group", { name: TABLE, exact: true });
  await expect(card).toBeVisible();
  const open = card.getByRole("button", { name: "Abrir mesa" });
  if (await open.isVisible()) await open.click();
  await card.getByRole("link", { name: "Tomar pedido" }).click();

  await mozo.getByRole("button", { name: "Añadir Lomo saltado" }).click();
  await expect(mozo.getByText("Lomo saltado", { exact: true }).last()).toBeVisible();
  await mozo.getByRole("button", { name: "Añadir Chicha morada" }).click();
  await expect(mozo.getByTestId("order-total")).toHaveText(/54\.00/);
  await mozo.getByRole("button", { name: "Enviar a cocina" }).click();
  await expect(mozo.getByText("Pedido enviado a cocina")).toBeVisible();

  const ticket = cook.getByTestId("ticket").filter({ hasText: TABLE });
  await ticket.getByRole("button", { name: "Empezar" }).click();
  await ticket.getByRole("button", { name: "Listo" }).click();
  await expect(cook.getByRole("region", { name: "Listo" }).getByText(TABLE)).toBeVisible();

  await mozo.goto("/staff/orders");
  await mozo.getByRole("button", { name: "Servido" }).first().click();
  await expect(mozo.getByText("Nada listo por ahora")).toBeVisible();

  await floorList(mozo);
  await card.getByRole("button", { name: "Cuenta" }).click();
  const dialog = mozo.getByRole("dialog");
  await expect(dialog.getByText(/54\.00/).last()).toBeVisible();
  await dialog.getByRole("button", { name: "Cobrar y cerrar mesa" }).click();
  await expect(card.getByText("Libre")).toBeVisible();
});
