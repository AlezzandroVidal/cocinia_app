import { defineConfig, devices } from "@playwright/test";

// Requiere `make api` y `make web` corriendo contra un Supabase con los datos de demo
export default defineConfig({
  testDir: "e2e",
  // Comparten datos reales del restaurante demo: se ejecutan en serie
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
