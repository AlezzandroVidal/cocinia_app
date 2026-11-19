import { useEffect, useRef, type ReactNode } from "react";

import { MessageBubble } from "@/components/chat/message-bubble";
import { RatingButtons } from "@/components/chat/rating-buttons";
import type { ChatMessage, Rating } from "@/lib/agent/chat-state";

interface ChatThreadProps {
  messages: ChatMessage[];
  streaming: boolean;
  welcome: string;
  renderExtras?: (message: ChatMessage) => ReactNode;
  onRate?: (messageId: number, rating: Rating, previous: Rating) => void;
}

export function ChatThread({
  messages,
  streaming,
  welcome,
  renderExtras,
  onRate,
}: ChatThreadProps) {
  const end = useRef<HTMLDivElement>(null);
  const last = messages.at(-1);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages]);

  return (
    <>
      <ul className="flex flex-col gap-4" aria-live="polite">
        {messages.length === 0 && (
          <li className="rounded-lg border bg-card px-4 py-3 text-sm text-ink">{welcome}</li>
        )}
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} pending={streaming && message === last}>
            {renderExtras?.(message)}
            {onRate && message.messageId && (
              <RatingButtons
                rating={message.rating}
                onRate={(rating) => onRate(message.messageId!, rating, message.rating ?? null)}
              />
            )}
          </MessageBubble>
        ))}
      </ul>
      <div ref={end} />
    </>
  );
}
