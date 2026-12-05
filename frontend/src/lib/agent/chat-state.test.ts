import { chatReducer, initialChat } from "./chat-state";

describe("chatReducer", () => {
  it("arma la respuesta del asistente a partir de los eventos", () => {
    let state = chatReducer(initialChat, { type: "send", id: "1", text: "Quiero un lomo" });
    state = chatReducer(state, {
      type: "tool",
      tool: { name: "search_menu", label: "Buscando en la carta…", ok: true },
    });
    state = chatReducer(state, {
      type: "items",
      dishes: [{ id: "m1", name: "Lomo", price: 42, image_url: null, allergens: [] }],
    });
    state = chatReducer(state, { type: "delta", text: "Te " });
    state = chatReducer(state, { type: "delta", text: "recomiendo el lomo." });
    state = chatReducer(state, { type: "done" });
    const [user, assistant] = state.messages;
    expect(user).toMatchObject({ role: "user", text: "Quiero un lomo" });
    expect(assistant).toMatchObject({ role: "assistant", text: "Te recomiendo el lomo." });
    expect(assistant.tools).toHaveLength(1);
    expect(assistant.dishes[0].name).toBe("Lomo");
    expect(state.streaming).toBe(false);
  });

  it("un error termina el turno y queda en el mensaje", () => {
    let state = chatReducer(initialChat, { type: "send", id: "1", text: "hola" });
    state = chatReducer(state, { type: "error", detail: "No disponible" });
    expect(state.streaming).toBe(false);
    expect(state.messages[1].error).toBe("No disponible");
  });
});

describe("acciones propuestas", () => {
  it("una acción sensible queda en el mensaje para confirmarla con un botón", () => {
    let state = chatReducer(initialChat, { type: "send", id: "1", text: "cierra la mesa 4" });
    const action = {
      title: "Cobrar y cerrar la mesa 4",
      description: "",
      method: "POST" as const,
      path: "/sessions/s1/close",
      body: null,
    };
    state = chatReducer(state, { type: "action", action });
    expect(state.messages[1].actions).toEqual([action]);
  });

  it("guarda el id del mensaje para valorarlo", () => {
    let state = chatReducer(initialChat, { type: "send", id: "1", text: "hola" });
    state = chatReducer(state, { type: "delta", text: "Hola." });
    state = chatReducer(state, { type: "done", messageId: 7 });
    state = chatReducer(state, { type: "rate", messageId: 7, rating: 1 });
    expect(state.messages[1]).toMatchObject({ messageId: 7, rating: 1 });
    state = chatReducer(state, { type: "rate", messageId: 7, rating: null });
    expect(state.messages[1].rating).toBeNull();
  });
});

describe("historial y edición", () => {
  it("carga un chat guardado, anota el id del mensaje y trunca al editar", () => {
    const saved = {
      id: "db-1",
      role: "user" as const,
      text: "hola",
      attachments: [],
      tools: [],
      dishes: [],
      cart: [],
      charts: [],
      actions: [],
      messageId: 1,
    };
    let state = chatReducer(initialChat, { type: "load", messages: [saved] });
    expect(state.messages).toHaveLength(1);
    state = chatReducer(state, {
      type: "send",
      id: "2",
      text: "mira",
      attachments: [{ name: "carta.png", kind: "image" }],
    });
    state = chatReducer(state, { type: "saved", userMessageId: 9 });
    expect(state.messages[1]).toMatchObject({ messageId: 9, attachments: [{ name: "carta.png" }] });
    state = chatReducer(state, { type: "done" });
    state = chatReducer(state, { type: "truncate", fromId: "2-u" });
    expect(state.messages.map((m) => m.id)).toEqual(["db-1"]);
  });
});
