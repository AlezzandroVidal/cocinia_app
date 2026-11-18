import { expect, test, type Browser, type Page } from "@playwright/test";

const qr = process.env.E2E_CUSTOMER_QR;
const waiter = { email: process.env.E2E_WAITER_EMAIL, password: process.env.E2E_WAITER_PASSWORD };
const kitchen = {
  email: process.env.E2E_KITCHEN_EMAIL,
  password: process.env.E2E_KITCHEN_PASSWORD,
};

test.skip(
  !qr || !waiter.email || !kitchen.email,
  "Define E2E_CUSTOMER_QR, E2E_WAITER_* y E2E_KITCHEN_* (ver README)",
);

async function staff(browser: Browser, user: typeof waiter): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/login");
  await page.getByLabel("Correo").fill(user.email!);
  await page.getByLabel("Contraseña").fill(user.password!);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.waitForURL(/\/staff\//);
  return page;
}

test("el comensal pide desde el QR, sigue su pedido y pide la cuenta", async ({ browser }) => {
  const cook = await staff(browser, kitchen);
  const mozo = await staff(browser, waiter);
  const guest = await (
    await browser.newContext({ viewport: { width: 390, height: 844 } })
  ).newPage();

  await guest.goto(`/r/demo/mesa/${qr}`);
  await expect(guest).toHaveURL(/\/r\/demo$/);
  await guest.getByRole("button", { name: /^Ceviche clásico/ }).click();
  await guest.getByLabel("Nota para cocina").fill("poco ají");
  await guest.getByRole("button", { name: /Añadir ·/ }).click();
  await guest.getByRole("button", { name: /Ver pedido · 1/ }).click();
  await guest.getByRole("button", { name: /Enviar a cocina/ }).click();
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
  await mozo.getByRole("button", { name: "Servido" }).first().click();
  await mozo.goto("/staff/floor");
  await card.getByRole("button", { name: "Cuenta" }).click();
  await mozo.getByRole("dialog").getByRole("button", { name: "Cobrar y cerrar mesa" }).click();

  await guest.reload();
  await expect(guest.getByText("¡Gracias por tu visita!")).toBeVisible();
});
