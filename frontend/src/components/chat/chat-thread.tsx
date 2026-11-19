import { useEffect, useRef, type ReactNode } from "react";

import { MessageBubble } from "@/components/chat/message-bubble";
import type { ChatMessage } from "@/lib/agent/chat-state";

interface ChatThreadProps {
  messages: ChatMessage[];
  streaming: boolean;
  welcome: string;
  renderExtras?: (message: ChatMessage) => ReactNode;
}

export function ChatThread({ messages, streaming, welcome, renderExtras }: ChatThreadProps) {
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
          </MessageBubble>
        ))}
      </ul>
      <div ref={end} />
    </>
  );
}
