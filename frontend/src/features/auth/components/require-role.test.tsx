import { screen } from "@testing-library/react";

import { useStaffProfile } from "@/lib/auth/use-staff-profile";
import { renderAt } from "@/lib/test-utils";

import { RequireRole } from "./require-role";

vi.mock("@/lib/auth/use-staff-profile", () => ({ useStaffProfile: vi.fn() }));

const profile = (role: "admin" | "waiter" | "kitchen") => ({
  data: {
    id: "u",
    role,
    fullName: "X",
    restaurantId: "r",
    restaurantName: "R",
    restaurantSlug: "demo",
  },
  isPending: false,
});

const routes = {
  "/staff/admin/menu": (
    <RequireRole roles={["admin"]}>
      <p>Carta admin</p>
    </RequireRole>
  ),
  "/staff/floor": <p>Salón</p>,
  "/login": <p>Login</p>,
};

describe("RequireRole", () => {
  it("sin sesión manda al login", () => {
    vi.mocked(useStaffProfile).mockReturnValue({ data: null, isPending: false } as never);
    renderAt("/staff/admin/menu", routes);
    expect(screen.getByText("Login")).toBeInTheDocument();
  });

  it("el mozo no ve pantallas de admin y va a su inicio", () => {
    vi.mocked(useStaffProfile).mockReturnValue(profile("waiter") as never);
    renderAt("/staff/admin/menu", routes);
    expect(screen.queryByText("Carta admin")).not.toBeInTheDocument();
    expect(screen.getByText("Salón")).toBeInTheDocument();
  });

  it("el admin entra", () => {
    vi.mocked(useStaffProfile).mockReturnValue(profile("admin") as never);
    renderAt("/staff/admin/menu", routes);
    expect(screen.getByText("Carta admin")).toBeInTheDocument();
  });
});
