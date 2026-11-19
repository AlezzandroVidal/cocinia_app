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
  total: string;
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

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  tools: ChatTool[];
  dishes: ChatDish[];
  confirm?: ChatConfirm;
  actions: ChatAction[];
  error?: string;
}

export interface ChatState {
  messages: ChatMessage[];
  streaming: boolean;
}

export type ChatEvent =
  | { type: "send"; id: string; text: string }
  | { type: "delta"; text: string }
  | { type: "tool"; tool: ChatTool }
  | { type: "items"; dishes: ChatDish[] }
  | { type: "confirm"; confirm: ChatConfirm }
  | { type: "action"; action: ChatAction }
  | { type: "error"; detail: string }
  | { type: "done" };

export const initialChat: ChatState = { messages: [], streaming: false };

const empty = (id: string, role: ChatMessage["role"], text = ""): ChatMessage => ({
  id,
  role,
  text,
  tools: [],
  dishes: [],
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
          empty(`${action.id}-u`, "user", action.text),
          empty(`${action.id}-a`, "assistant"),
        ],
      };
    case "delta":
      return updateLast(state, (m) => ({ ...m, text: m.text + action.text }));
    case "tool":
      return updateLast(state, (m) => ({ ...m, tools: [...m.tools, action.tool] }));
    case "items":
      return updateLast(state, (m) => ({ ...m, dishes: action.dishes }));
    case "confirm":
      return updateLast(state, (m) => ({ ...m, confirm: action.confirm }));
    case "action":
      return updateLast(state, (m) => ({ ...m, actions: [...m.actions, action.action] }));
    case "error":
      return { ...updateLast(state, (m) => ({ ...m, error: action.detail })), streaming: false };
    case "done":
      return { ...state, streaming: false };
  }
}
