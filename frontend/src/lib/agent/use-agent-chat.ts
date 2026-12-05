import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useReducer, useRef, useState } from "react";

import {
  chatReducer,
  initialChat,
  type ChatAction,
  type ChatCartChange,
  type ChatConfirm,
  type ChatChart,
  type ChatDish,
  type ChatMessage,
  type ChatTool,
  type Rating,
} from "@/lib/agent/chat-state";
import {
  fetchThreadMessages,
  threadKeys,
  type Attachment,
  type ChatAuth,
} from "@/lib/agent/threads";
import { api, apiFetch } from "@/lib/api";
import { readSse } from "@/lib/sse";

interface AgentChatOptions {
  auth?: ChatAuth;
  storageKey: string;
  onOrderChange?: (change: ChatCartChange) => void;
}

function readStored(key: string) {
  try {
    return localStorage.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
}

function writeStored(key: string, id: string | undefined) {
  try {
    if (id) localStorage.setItem(key, id);
    else localStorage.removeItem(key);
  } catch {
    // Sin almacenamiento la conversación sigue viva mientras la pestaña esté abierta
  }
}

export function useAgentChat({ auth = {}, storageKey, onOrderChange }: AgentChatOptions) {
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(chatReducer, initialChat);
  const [conversationId, setConversationId] = useState(() => readStored(storageKey));
  const [loading, setLoading] = useState(false);
  const current = useRef(conversationId);

  const select = (id: string | undefined) => {
    current.current = id;
    setConversationId(id);
    writeStored(storageKey, id);
  };

  const open = async (id: string) => {
    select(id);
    setLoading(true);
    try {
      dispatch({ type: "load", messages: await fetchThreadMessages(id, auth) });
    } catch {
      // Un chat oculto o de otra visita ya no existe: se empieza uno nuevo
      select(undefined);
      dispatch({ type: "load", messages: [] });
    } finally {
      setLoading(false);
    }
  };

  const startNew = () => {
    select(undefined);
    dispatch({ type: "load", messages: [] });
  };

  useEffect(() => {
    // Al volver a la página se reabre el último chat desde el servidor
    if (current.current) void open(current.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = async (text: string, attachments: Attachment[] = [], editing?: ChatMessage) => {
    if (editing) dispatch({ type: "truncate", fromId: editing.id });
    dispatch({
      type: "send",
      id: crypto.randomUUID(),
      text,
      attachments: attachments.map(({ name, kind }) => ({ name, kind })),
    });
    let messageId: number | null = null;
    try {
      const response = await apiFetch("/agent/chat", {
        method: "POST",
        body: {
          message: text,
          conversation_id: current.current,
          edit_message_id: editing?.messageId,
          attachments,
        },
        ...auth,
      });
      await readSse(response, ({ event, data }) => {
        const payload = data as Record<string, unknown>;
        if (event === "meta") {
          if (payload.conversation_id !== current.current)
            select(payload.conversation_id as string);
          dispatch({ type: "saved", userMessageId: payload.user_message_id as number });
        }
        if (event === "delta") dispatch({ type: "delta", text: payload.text as string });
        if (event === "tool") dispatch({ type: "tool", tool: payload as unknown as ChatTool });
        if (event === "items") dispatch({ type: "items", dishes: payload.items as ChatDish[] });
        if (event === "confirm")
          dispatch({ type: "confirm", confirm: payload as unknown as ChatConfirm });
        if (event === "cart") {
          const change = payload as unknown as ChatCartChange;
          dispatch({ type: "cart", change });
          onOrderChange?.(change);
        }
        if (event === "confirm_action")
          dispatch({ type: "action", action: payload as unknown as ChatAction });
        if (event === "chart") dispatch({ type: "chart", chart: payload as unknown as ChatChart });
        if (event === "error") dispatch({ type: "error", detail: payload.detail as string });
        if (event === "done") messageId = payload.message_id as number | null;
      });
      dispatch({ type: "done", messageId });
    } catch (error) {
      dispatch({ type: "error", detail: (error as Error).message });
    }
    void queryClient.invalidateQueries({ queryKey: threadKeys.all(storageKey) });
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

  return { ...state, conversationId, loading, send, rate, open, startNew };
}
