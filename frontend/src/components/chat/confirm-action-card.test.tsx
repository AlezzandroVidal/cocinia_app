import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { api } from "@/lib/api";

import { ConfirmActionCard } from "./confirm-action-card";

vi.mock("@/lib/api", () => ({ api: vi.fn() }));

const invite = {
  title: "Invitar a Ana como mozo",
  description: "Se crea la cuenta ana@cocinia.pe con una contraseña temporal.",
  method: "POST" as const,
  path: "/staff",
  body: { email: "ana@cocinia.pe", full_name: "Ana", role: "waiter" },
};

function renderCard(onDone = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ConfirmActionCard action={invite} onDone={onDone} />
    </QueryClientProvider>,
  );
  return onDone;
}

describe("ConfirmActionCard", () => {
  it("no ejecuta nada hasta que la persona confirma", async () => {
    vi.mocked(api).mockResolvedValue({ temporary_password: "Clave-Temporal-1" });
    const onDone = renderCard();
    expect(api).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(api).toHaveBeenCalledWith("/staff", { method: "POST", body: invite.body });
    expect(await screen.findByText("Clave-Temporal-1")).toBeInTheDocument();
    expect(onDone).toHaveBeenCalled();
  });
});
