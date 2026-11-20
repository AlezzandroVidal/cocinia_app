import { expect, type Browser, type Page } from "@playwright/test";

export interface StaffUser {
  email?: string;
  password?: string;
}

export const waiter: StaffUser = {
  email: process.env.E2E_WAITER_EMAIL,
  password: process.env.E2E_WAITER_PASSWORD,
};
export const kitchen: StaffUser = {
  email: process.env.E2E_KITCHEN_EMAIL,
  password: process.env.E2E_KITCHEN_PASSWORD,
};

export async function staffLogin(browser: Browser, user: StaffUser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/login");
  await page.getByLabel("Correo").fill(user.email!);
  await page.getByLabel("Contraseña").fill(user.password!);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.waitForURL(/\/staff\//);
  return page;
}

// El salón abre en el plano; las tarjetas con acciones están en la pestaña «Lista»
export async function floorList(page: Page) {
  await page.goto("/staff/floor");
  await page.getByRole("tab", { name: "Lista" }).click();
}

// Esperan la respuesta antes de seguir: navegar o recargar enseguida cancelaría la petición
async function clickAndWait(page: Page, click: () => Promise<void>, method: string, path: string) {
  const done = page.waitForResponse(
    (r) => r.request().method() === method && r.url().includes(path),
  );
  await click();
  expect((await done).ok()).toBe(true);
}

export const markServed = (page: Page) =>
  clickAndWait(
    page,
    () => page.getByRole("button", { name: "Servido" }).first().click(),
    "PATCH",
    "/status",
  );

export const closeTable = (page: Page) =>
  clickAndWait(
    page,
    () => page.getByRole("dialog").getByRole("button", { name: "Cobrar y cerrar mesa" }).click(),
    "POST",
    "/close",
  );
