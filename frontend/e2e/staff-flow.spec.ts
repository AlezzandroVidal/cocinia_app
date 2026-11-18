import { expect, test, type Browser, type Page } from "@playwright/test";

const TABLE = "Mesa 5";
const waiter = { email: process.env.E2E_WAITER_EMAIL, password: process.env.E2E_WAITER_PASSWORD };
const kitchen = {
  email: process.env.E2E_KITCHEN_EMAIL,
  password: process.env.E2E_KITCHEN_PASSWORD,
};

test.skip(!waiter.email || !kitchen.email, "Define E2E_WAITER_* y E2E_KITCHEN_* (ver README)");

async function login(browser: Browser, user: typeof waiter): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/login");
  await page.getByLabel("Correo").fill(user.email!);
  await page.getByLabel("Contraseña").fill(user.password!);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.waitForURL(/\/staff\//);
  return page;
}

test("mozo envía un pedido, cocina lo prepara en vivo y el mozo cobra", async ({ browser }) => {
  const cook = await login(browser, kitchen);
  const mozo = await login(browser, waiter);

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

  await mozo.goto("/staff/floor");
  await card.getByRole("button", { name: "Cuenta" }).click();
  const dialog = mozo.getByRole("dialog");
  await expect(dialog.getByText(/54\.00/).last()).toBeVisible();
  await dialog.getByRole("button", { name: "Cobrar y cerrar mesa" }).click();
  await expect(card.getByText("Libre")).toBeVisible();
});
