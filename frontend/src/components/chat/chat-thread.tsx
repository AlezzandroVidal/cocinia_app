import { Pencil } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Fueguito } from "@/components/brand/fueguito";
import { AttachmentChips } from "@/components/chat/attachment-chips";
import { MessageBubble } from "@/components/chat/message-bubble";
import { MessageEditor } from "@/components/chat/message-editor";
import { RatingButtons } from "@/components/chat/rating-buttons";
import type { ChatMessage, Rating } from "@/lib/agent/chat-state";

interface ChatThreadProps {
  messages: ChatMessage[];
  streaming: boolean;
  welcome: string;
  renderExtras?: (message: ChatMessage) => ReactNode;
  onRate?: (messageId: number, rating: Rating, previous: Rating) => void;
  onEdit?: (message: ChatMessage, text: string) => void;
}

export function ChatThread({
  messages,
  streaming,
  welcome,
  renderExtras,
  onRate,
  onEdit,
}: ChatThreadProps) {
  const end = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const last = messages.at(-1);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages]);

  return (
    <>
      <ul className="flex flex-col gap-4" aria-live="polite">
        {messages.length === 0 && (
          <li className="flex flex-col items-center gap-3 pt-2 text-center">
            <Fueguito pose="wave" float className="h-28" alt="Fueguito te saluda" />
            <p className="max-w-sm rounded-lg border bg-card px-4 py-3 text-sm text-ink">
              {welcome}
            </p>
          </li>
        )}
        {messages.map((message) =>
          editing === message.id && onEdit ? (
            <li key={message.id} className="flex justify-end">
              <MessageEditor
                initial={message.text}
                onCancel={() => setEditing(null)}
                onSave={(text) => {
                  setEditing(null);
                  onEdit(message, text);
                }}
              />
            </li>
          ) : (
            <MessageBubble
              key={message.id}
              message={message}
              pending={streaming && message === last}
            >
              <AttachmentChips attachments={message.attachments} />
              {renderExtras?.(message)}
              {onEdit && message.role === "user" && message.messageId && !streaming && (
                <button
                  type="button"
                  onClick={() => setEditing(message.id)}
                  aria-label="Editar tu mensaje"
                  className="flex min-h-8 items-center gap-1 rounded-full px-2 text-xs text-muted-foreground hover:bg-muted"
                >
                  <Pencil className="size-3" />
                  Editar
                </button>
              )}
              {onRate && message.role === "assistant" && message.messageId && (
                <RatingButtons
                  rating={message.rating}
                  onRate={(rating) => onRate(message.messageId!, rating, message.rating ?? null)}
                />
              )}
            </MessageBubble>
          ),
        )}
      </ul>
      <div ref={end} />
    </>
  );
}
