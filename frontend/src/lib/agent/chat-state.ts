export interface ChatDish {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  allergens: string[];
}

export interface ChatConfirm {
  order_id: string;
  lines: { line_id: string; name: string; quantity: number; notes: string | null }[];
  note?: string | null;
  total: string;
}

/** Lo que el agente cambió en el pedido del comensal */
export interface ChatCartChange {
  change: "added" | "removed";
  name: string;
  quantity: number;
}

export interface ChatAction {
  title: string;
  description: string;
  method: "POST" | "PATCH" | "DELETE";
  path: string;
  body: Record<string, unknown> | null;
}

export interface ChatTool {
  name: string;
  label: string;
  ok: boolean;
}

export interface ChatAttachment {
  name: string;
  kind: "image" | "document";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  attachments: ChatAttachment[];
  tools: ChatTool[];
  dishes: ChatDish[];
  confirm?: ChatConfirm;
  cart: ChatCartChange[];
  actions: ChatAction[];
  error?: string;
  /** id en la base: permite editar (usuario) o valorar (asistente) */
  messageId?: number;
  rating?: Rating;
}

export type Rating = 1 | -1 | null;

export interface ChatState {
  messages: ChatMessage[];
  streaming: boolean;
}

export type ChatEvent =
  | { type: "send"; id: string; text: string; attachments?: ChatAttachment[] }
  | { type: "load"; messages: ChatMessage[] }
  | { type: "saved"; userMessageId: number }
  | { type: "truncate"; fromId: string }
  | { type: "delta"; text: string }
  | { type: "tool"; tool: ChatTool }
  | { type: "items"; dishes: ChatDish[] }
  | { type: "confirm"; confirm: ChatConfirm }
  | { type: "cart"; change: ChatCartChange }
  | { type: "action"; action: ChatAction }
  | { type: "error"; detail: string }
  | { type: "done"; messageId?: number | null }
  | { type: "rate"; messageId: number; rating: Rating };

export const initialChat: ChatState = { messages: [], streaming: false };

const empty = (
  id: string,
  role: ChatMessage["role"],
  text = "",
  attachments: ChatAttachment[] = [],
): ChatMessage => ({
  id,
  role,
  text,
  attachments,
  tools: [],
  dishes: [],
  cart: [],
  actions: [],
});

function updateLast(state: ChatState, patch: (message: ChatMessage) => ChatMessage): ChatState {
  const messages = [...state.messages];
  messages[messages.length - 1] = patch(messages[messages.length - 1]);
  return { ...state, messages };
}

export function chatReducer(state: ChatState, action: ChatEvent): ChatState {
  switch (action.type) {
    case "send":
      return {
        streaming: true,
        messages: [
          ...state.messages,
          empty(`${action.id}-u`, "user", action.text, action.attachments),
          empty(`${action.id}-a`, "assistant"),
        ],
      };
    case "load":
      return { messages: action.messages, streaming: false };
    case "saved": {
      // El mensaje del usuario es el penúltimo: el último es la respuesta en curso
      const messages = [...state.messages];
      const index = messages.length - 2;
      messages[index] = { ...messages[index], messageId: action.userMessageId };
      return { ...state, messages };
    }
    case "truncate": {
      const index = state.messages.findIndex((m) => m.id === action.fromId);
      return index < 0 ? state : { ...state, messages: state.messages.slice(0, index) };
    }
    case "delta":
      return updateLast(state, (m) => ({ ...m, text: m.text + action.text }));
    case "tool":
      return updateLast(state, (m) => ({ ...m, tools: [...m.tools, action.tool] }));
    case "items":
      return updateLast(state, (m) => ({ ...m, dishes: action.dishes }));
    case "confirm":
      return updateLast(state, (m) => ({ ...m, confirm: action.confirm }));
    case "cart":
      return updateLast(state, (m) => ({ ...m, cart: [...m.cart, action.change] }));
    case "action":
      return updateLast(state, (m) => ({ ...m, actions: [...m.actions, action.action] }));
    case "error":
      return { ...updateLast(state, (m) => ({ ...m, error: action.detail })), streaming: false };
    case "done":
      return {
        ...updateLast(state, (m) => ({ ...m, messageId: action.messageId ?? undefined })),
        streaming: false,
      };
    case "rate":
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.messageId === action.messageId ? { ...m, rating: action.rating } : m,
        ),
      };
  }
}
