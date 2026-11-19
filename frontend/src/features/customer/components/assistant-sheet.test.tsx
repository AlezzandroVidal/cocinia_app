import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { apiFetch } from "@/lib/api";

import { AssistantSheet } from "./assistant-sheet";

vi.mock("@/lib/api", () => ({ apiFetch: vi.fn() }));

const SSE =
  [
    'event: meta\ndata: {"conversation_id":"c1"}',
    'event: tool\ndata: {"name":"search_menu","label":"Buscando en la carta…","ok":true}',
    'event: items\ndata: {"items":[{"id":"m1","name":"Chicha morada","price":12,"image_url":null,"allergens":[]}]}',
    'event: delta\ndata: {"text":"Te recomiendo "}',
    'event: delta\ndata: {"text":"la chicha."}',
    'event: confirm\ndata: {"order_id":"o1","lines":[{"line_id":"l1","name":"Chicha morada","quantity":1,"notes":null}],"total":"12.00"}',
    "event: done\ndata: {}",
  ].join("\n\n") + "\n\n";

function renderSheet() {
  const props = {
    onAddDish: vi.fn(),
    onConfirm: vi.fn().mockResolvedValue(undefined),
    onOrderChange: vi.fn(),
  };
  render(<AssistantSheet slug="demo" session="token" sending={false} {...props} />);
  return props;
}

describe("AssistantSheet", () => {
  it("muestra la respuesta en streaming con tools, platos y confirmación", async () => {
    vi.mocked(apiFetch).mockResolvedValue(new Response(SSE));
    const props = renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "Abrir el asistente" }));
    await userEvent.click(screen.getByRole("button", { name: "¿Qué me recomiendas?" }));

    expect(await screen.findByText("Te recomiendo la chicha.")).toBeInTheDocument();
    expect(screen.getByText("Buscando en la carta")).toBeInTheDocument();
    expect(vi.mocked(apiFetch).mock.calls[0][1]).toMatchObject({
      tableSession: "token",
      body: { message: "¿Qué me recomiendas?" },
    });

    await userEvent.click(screen.getByRole("button", { name: "Añadir Chicha morada" }));
    expect(props.onAddDish).toHaveBeenCalledWith(expect.objectContaining({ id: "m1" }));

    await userEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));
    expect(props.onConfirm).toHaveBeenCalledWith("o1");
    expect(await screen.findByText("Enviado a cocina ✓")).toBeInTheDocument();
  });

  it("si la IA no está disponible lo dice con amabilidad", async () => {
    vi.mocked(apiFetch).mockResolvedValue(
      new Response(
        'event: error\ndata: {"code":"llm_unavailable","detail":"El asistente no está disponible ahora."}\n\n',
      ),
    );
    renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "Abrir el asistente" }));
    await userEvent.type(screen.getByLabelText("Mensaje para el asistente"), "hola{Enter}");
    expect(await screen.findByText("El asistente no está disponible ahora.")).toBeInTheDocument();
  });
});
