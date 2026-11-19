import { useReducer, useRef } from "react";

import {
  chatReducer,
  initialChat,
  type ChatAction,
  type ChatConfirm,
  type ChatDish,
  type ChatTool,
  type Rating,
} from "@/lib/agent/chat-state";
import { api, apiFetch, type ApiOptions } from "@/lib/api";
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
    let messageId: number | null = null;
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
        if (event === "done") messageId = payload.message_id as number | null;
      });
      dispatch({ type: "done", messageId });
    } catch (error) {
      dispatch({ type: "error", detail: (error as Error).message });
    }
  };

  const rate = async (id: number, rating: Rating, previous: Rating) => {
    dispatch({ type: "rate", messageId: id, rating });
    try {
      await api(`/agent/messages/${id}/rating`, { method: "PUT", body: { rating }, ...auth });
    } catch {
      // Valorar es opcional: si falla se revierte sin interrumpir la conversación
      dispatch({ type: "rate", messageId: id, rating: previous });
    }
  };

  return { ...state, send, rate };
}
