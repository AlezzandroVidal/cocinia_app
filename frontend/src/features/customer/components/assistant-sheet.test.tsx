import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { api, apiFetch } from "@/lib/api";
import { renderAt } from "@/lib/test-utils";

import { AssistantSheet } from "./assistant-sheet";

vi.mock("@/lib/api", () => ({ apiFetch: vi.fn(), api: vi.fn() }));

const SSE =
  [
    'event: meta\ndata: {"conversation_id":"c1","user_message_id":7}',
    'event: tool\ndata: {"name":"search_menu","label":"Buscando en la carta…","ok":true}',
    'event: items\ndata: {"items":[{"id":"m1","name":"Chicha morada","price":12,"image_url":null,"allergens":[]}]}',
    'event: delta\ndata: {"text":"Te recomiendo "}',
    'event: delta\ndata: {"text":"la chicha."}',
    'event: cart\ndata: {"change":"added","name":"Chicha morada","quantity":2}',
    'event: confirm\ndata: {"order_id":"o1","lines":[{"line_id":"l1","name":"Chicha morada","quantity":1,"notes":null}],"total":"12.00"}',
    "event: done\ndata: {}",
  ].join("\n\n") + "\n\n";

function renderSheet() {
  const props = {
    onAddDish: vi.fn(),
    onConfirm: vi.fn().mockResolvedValue(undefined),
    onOrderChange: vi.fn(),
    onOpenCart: vi.fn(),
  };
  renderAt("/", {
    "/": (
      <AssistantSheet
        slug="demo"
        session="token"
        wide={false}
        open
        onOpenChange={() => {}}
        orderCount={2}
        sending={false}
        {...props}
      />
    ),
  });
  return props;
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(api).mockReset();
  vi.mocked(apiFetch).mockReset();
  vi.mocked(api).mockImplementation(async (path: string) =>
    path === "/agent/conversations"
      ? [{ id: "c0", title: "Mi cumpleaños", updated_at: "2026-11-19T20:00:00Z" }]
      : [
          { id: 1, role: "user", content: "¿Tienen torta?", attachments: [], rating: null },
          {
            id: 2,
            role: "assistant",
            content: "Sí, suspiro limeño.",
            attachments: [],
            rating: null,
          },
        ],
  );
});

describe("AssistantSheet", () => {
  it("muestra la respuesta en streaming con tools, platos, cambios del pedido y confirmación", async () => {
    vi.mocked(apiFetch).mockResolvedValue(new Response(SSE));
    const props = renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "¿Qué me recomiendas?" }));

    expect(await screen.findByText("Te recomiendo la chicha.")).toBeInTheDocument();
    expect(screen.getByText("Buscando en la carta")).toBeInTheDocument();
    expect(vi.mocked(apiFetch).mock.calls[0][1]).toMatchObject({
      tableSession: "token",
      body: { message: "¿Qué me recomiendas?" },
    });

    expect(props.onOrderChange).toHaveBeenCalledWith({
      change: "added",
      name: "Chicha morada",
      quantity: 2,
    });
    expect(screen.getByText("Tu pedido se actualizó")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ver pedido" }));
    await userEvent.click(screen.getByRole("button", { name: "Ver tu pedido, 2 platos" }));
    expect(props.onOpenCart).toHaveBeenCalledTimes(2);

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
    await userEvent.type(screen.getByLabelText("Mensaje para el asistente"), "hola{Enter}");
    expect(await screen.findByText("El asistente no está disponible ahora.")).toBeInTheDocument();
  });

  it("lista los chats de la visita y reabre uno anterior", async () => {
    renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "Ver chats anteriores" }));
    const history = await screen.findAllByRole("button", { name: /Mi cumpleaños/ });
    await userEvent.click(history[0]);
    expect(await screen.findByText("Sí, suspiro limeño.")).toBeInTheDocument();
    expect(vi.mocked(api)).toHaveBeenCalledWith("/agent/conversations/c0/messages", {
      tableSession: "token",
    });
  });

  it("editar un mensaje lo reenvía reemplazando lo que siguió", async () => {
    vi.mocked(apiFetch).mockImplementation(async () => new Response(SSE));
    renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "¿Qué me recomiendas?" }));
    await screen.findByText("Te recomiendo la chicha.");
    await userEvent.click(screen.getByRole("button", { name: "Editar tu mensaje" }));
    const editor = screen.getByLabelText("Editar mensaje");
    await userEvent.clear(editor);
    await userEvent.type(editor, "¿Y sin azúcar?");
    await userEvent.click(within(editor.closest("form")!).getByRole("button", { name: "Enviar" }));
    expect(vi.mocked(apiFetch).mock.calls[1][1]).toMatchObject({
      body: { message: "¿Y sin azúcar?", edit_message_id: 7, conversation_id: "c1" },
    });
  });

  it("adjunta un archivo y lo envía con el mensaje", async () => {
    vi.mocked(apiFetch).mockImplementation(async () => new Response(SSE));
    vi.mocked(api).mockImplementation(async (path: string) =>
      path === "/agent/attachments"
        ? { name: "alergias.txt", kind: "document", text: "Sin maní" }
        : [],
    );
    renderSheet();
    const file = new File(["Sin maní"], "alergias.txt", { type: "text/plain" });
    await userEvent.upload(screen.getByLabelText("Adjuntar archivo"), file);
    expect(await screen.findByText("alergias.txt")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Mensaje para el asistente"), "Lee esto{Enter}");
    expect(vi.mocked(apiFetch).mock.calls[0][1]).toMatchObject({
      body: { message: "Lee esto", attachments: [{ name: "alergias.txt", kind: "document" }] },
    });
  });
});
