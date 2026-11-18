import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { fetchProfile, signIn } from "@/lib/auth/api";
import { renderAt } from "@/lib/test-utils";

import { LoginPage } from "./login-page";

vi.mock("@/lib/auth/api", () => ({ signIn: vi.fn(), fetchProfile: vi.fn() }));

const routes = { "/login": <LoginPage />, "/staff/kitchen": <p>Cocina</p> };

async function fill(email: string, password: string) {
  await userEvent.type(screen.getByLabelText("Correo"), email);
  await userEvent.type(screen.getByLabelText("Contraseña"), password);
  await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));
}

describe("LoginPage", () => {
  beforeEach(() => vi.mocked(fetchProfile).mockResolvedValue(null));

  it("valida el formulario antes de llamar a Supabase", async () => {
    renderAt("/login", routes);
    await fill("no-es-correo", "123");
    expect(await screen.findByText("Escribe un correo válido")).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("muestra el error de credenciales", async () => {
    vi.mocked(signIn).mockRejectedValue(new Error("Correo o contraseña incorrectos"));
    renderAt("/login", routes);
    await fill("mozo@cocinia.test", "malaclave");
    expect(await screen.findByRole("alert")).toHaveTextContent("Correo o contraseña incorrectos");
  });

  it("lleva a cada rol a su pantalla", async () => {
    vi.mocked(signIn).mockResolvedValue();
    vi.mocked(fetchProfile).mockResolvedValueOnce(null).mockResolvedValue({
      id: "u",
      role: "kitchen",
      fullName: "C",
      restaurantId: "r",
      restaurantName: "R",
      restaurantSlug: "demo",
    });
    renderAt("/login", routes);
    await fill("cocina@ejemplo.test", "clave-de-prueba");
    expect(await screen.findByText("Cocina")).toBeInTheDocument();
  });
});
