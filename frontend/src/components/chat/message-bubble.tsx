import { Check, CircleAlert, LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import Markdown from "react-markdown";

import { AssistantAvatar, assistantPose } from "@/components/chat/assistant-avatar";
import { TypingDots } from "@/components/chat/typing-dots";
import type { ChatMessage } from "@/lib/agent/chat-state";
import { cn } from "@/lib/utils";

interface MessageBubbleProps {
  message: ChatMessage;
  pending: boolean;
  children?: ReactNode;
}

export function MessageBubble({ message, pending, children }: MessageBubbleProps) {
  const mine = message.role === "user";
  return (
    <li className={cn("flex gap-2", mine && "justify-end")}>
      {!mine && <AssistantAvatar pose={assistantPose(message, pending)} />}
      <div className={cn("flex min-w-0 flex-1 flex-col gap-2", mine ? "items-end" : "items-start")}>
        {message.tools.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {message.tools.map((tool, index) => (
              <span
                key={index}
                className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground"
              >
                {tool.ok ? (
                  <Check className="size-3 text-success" />
                ) : (
                  <CircleAlert className="size-3 text-danger" />
                )}
                {tool.label.replace("…", "")}
              </span>
            ))}
          </div>
        )}
        {(message.text || pending || message.error) && (
          <div
            className={cn(
              "max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-2.5 text-sm",
              mine
                ? "rounded-br-sm bg-primary text-primary-foreground"
                : "rounded-bl-sm border bg-card text-ink",
            )}
          >
            {message.error ? (
              <span className="flex items-start gap-2 text-danger">
                <CircleAlert className="mt-0.5 size-4 shrink-0" />
                {message.error}
              </span>
            ) : message.text && mine ? (
              message.text
            ) : message.text ? (
              // Los modelos responden en Markdown; react-markdown no interpreta HTML crudo
              <div className="chat-markdown whitespace-normal">
                <Markdown>{message.text}</Markdown>
              </div>
            ) : message.tools.length ? (
              <LoaderCircle className="size-4 animate-spin text-muted-foreground" />
            ) : (
              <TypingDots />
            )}
          </div>
        )}
        {children}
      </div>
    </li>
  );
}
