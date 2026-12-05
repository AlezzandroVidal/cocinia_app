import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { ChatMessage } from "@/lib/agent/chat-state";
import { api, type ApiOptions, type Schemas } from "@/lib/api";

export type Thread = Schemas["ThreadOut"];
export type Attachment = Schemas["Attachment"];
type ThreadMessage = Schemas["ThreadMessageOut"];
export type ChatAuth = Pick<ApiOptions, "tableSession" | "visitor">;

// La clave incluye la identidad: el historial de una mesa no se mezcla con el de otra
export const threadKeys = {
  all: (scope: string) => ["agent-threads", scope] as const,
};

export function toChatMessage(message: ThreadMessage): ChatMessage {
  return {
    id: `db-${message.id}`,
    role: message.role,
    text: message.content,
    attachments: message.attachments,
    tools: [],
    dishes: [],
    cart: [],
    actions: [],
    charts: [],
    messageId: message.id,
    rating: message.rating ?? null,
  };
}

export function useThreads(scope: string, auth: ChatAuth) {
  return useQuery({
    queryKey: threadKeys.all(scope),
    queryFn: () => api<Thread[]>("/agent/conversations", auth),
  });
}

export function fetchThreadMessages(id: string, auth: ChatAuth) {
  return api<ThreadMessage[]>(`/agent/conversations/${id}/messages`, auth).then((rows) =>
    rows.map(toChatMessage),
  );
}

export function useThreadActions(scope: string, auth: ChatAuth) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: threadKeys.all(scope) });
  const onError = (error: Error) => toast.error(error.message);
  const rename = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      api(`/agent/conversations/${id}`, { method: "PATCH", body: { title }, ...auth }),
    onSuccess: refresh,
    onError,
  });
  const hide = useMutation({
    mutationFn: (id: string) => api(`/agent/conversations/${id}`, { method: "DELETE", ...auth }),
    onSuccess: refresh,
    onError,
  });
  return { rename, hide, refresh };
}

export function useUploadAttachment(auth: ChatAuth) {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api<Attachment>("/agent/attachments", { method: "POST", form, ...auth });
    },
    onError: (error) => toast.error(error.message),
  });
}
