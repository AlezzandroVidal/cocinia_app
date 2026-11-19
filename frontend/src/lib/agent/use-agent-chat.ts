import { useReducer, useRef } from "react";

import {
  chatReducer,
  initialChat,
  type ChatAction,
  type ChatConfirm,
  type ChatDish,
  type ChatTool,
} from "@/lib/agent/chat-state";
import { apiFetch, type ApiOptions } from "@/lib/api";
import { readSse } from "@/lib/sse";

interface AgentChatOptions {
  auth?: Pick<ApiOptions, "tableSession">;
  storageKey: string;
  onOrderChange?: () => void;
}

function readConversation(key: string) {
  try {
    return localStorage.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
}

function storeConversation(key: string, id: string) {
  try {
    localStorage.setItem(key, id);
  } catch {
    // Sin almacenamiento la conversación sigue viva mientras la pestaña esté abierta
  }
}

export function useAgentChat({ auth, storageKey, onOrderChange }: AgentChatOptions) {
  const [state, dispatch] = useReducer(chatReducer, initialChat);
  const conversationId = useRef(readConversation(storageKey));

  const send = async (text: string) => {
    dispatch({ type: "send", id: crypto.randomUUID(), text });
    try {
      const response = await apiFetch("/agent/chat", {
        method: "POST",
        body: { message: text, conversation_id: conversationId.current },
        ...auth,
      });
      await readSse(response, ({ event, data }) => {
        const payload = data as Record<string, unknown>;
        if (event === "meta") {
          conversationId.current = payload.conversation_id as string;
          storeConversation(storageKey, conversationId.current);
        }
        if (event === "delta") dispatch({ type: "delta", text: payload.text as string });
        if (event === "tool") dispatch({ type: "tool", tool: payload as unknown as ChatTool });
        if (event === "items") dispatch({ type: "items", dishes: payload.items as ChatDish[] });
        if (event === "confirm")
          dispatch({ type: "confirm", confirm: payload as unknown as ChatConfirm });
        if (event === "cart") onOrderChange?.();
        if (event === "confirm_action")
          dispatch({ type: "action", action: payload as unknown as ChatAction });
        if (event === "error") dispatch({ type: "error", detail: payload.detail as string });
      });
      dispatch({ type: "done" });
    } catch (error) {
      dispatch({ type: "error", detail: (error as Error).message });
    }
  };

  return { ...state, send };
}
