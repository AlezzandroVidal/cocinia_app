import { History, SquarePen } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatThread } from "@/components/chat/chat-thread";
import { ThreadList } from "@/components/chat/thread-list";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { ChatMessage } from "@/lib/agent/chat-state";
import {
  useThreadActions,
  useThreads,
  useUploadAttachment,
  type ChatAuth,
} from "@/lib/agent/threads";
import type { useAgentChat } from "@/lib/agent/use-agent-chat";
import { cn } from "@/lib/utils";

interface ChatWorkspaceProps {
  chat: ReturnType<typeof useAgentChat>;
  scope: string;
  auth?: ChatAuth;
  header: ReactNode;
  welcome: string;
  suggestions: string[];
  renderExtras?: (message: ChatMessage) => ReactNode;
  /** En paneles angostos el historial va siempre en un panel aparte */
  compact?: boolean;
  /** Sin adjuntos (p. ej. el visitante anónimo de la landing) */
  noAttachments?: boolean;
}

export function ChatWorkspace(props: ChatWorkspaceProps) {
  const { chat, scope, auth = {}, header, welcome, suggestions, renderExtras, compact } = props;
  const { noAttachments } = props;
  const [historyOpen, setHistoryOpen] = useState(false);
  const threads = useThreads(scope, auth);
  const actions = useThreadActions(scope, auth);
  const upload = useUploadAttachment(auth);

  const list = (
    <ThreadList
      threads={threads.data}
      loading={threads.isPending}
      error={threads.isError}
      activeId={chat.conversationId}
      onSelect={(id) => {
        setHistoryOpen(false);
        void chat.open(id);
      }}
      onNew={() => {
        setHistoryOpen(false);
        chat.startNew();
      }}
      onRename={(id, title) => actions.rename.mutate({ id, title })}
      onHide={(id) =>
        actions.hide.mutate(id, {
          onSuccess: () => {
            toast.success("Chat eliminado");
            if (id === chat.conversationId) chat.startNew();
          },
        })
      }
    />
  );

  const historyButton = (
    <Button
      variant="ghost"
      size="icon"
      className={cn("size-11 shrink-0", !compact && "md:hidden")}
      aria-label="Ver chats anteriores"
      onClick={() => setHistoryOpen(true)}
    >
      <History />
    </Button>
  );

  return (
    <div className="flex h-full min-h-0 gap-4">
      {!compact && (
        <aside className="scrollbar-thin hidden w-64 shrink-0 overflow-y-auto border-r pr-4 md:block">
          {list}
        </aside>
      )}
      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side={compact ? "right" : "left"} className="w-72 p-4">
          <SheetTitle>Tus chats</SheetTitle>
          <SheetDescription className="sr-only">Abre, renombra o elimina un chat.</SheetDescription>
          {list}
        </SheetContent>
      </Sheet>
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1 border-b pb-3">
          {!compact && historyButton}
          <div className="min-w-0 flex-1">{header}</div>
          {compact && historyButton}
          <Button
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            aria-label="Chat nuevo"
            disabled={chat.streaming}
            onClick={chat.startNew}
          >
            <SquarePen />
          </Button>
        </div>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-x-hidden overflow-y-auto py-4">
          {chat.loading ? (
            <p className="text-sm text-muted-foreground">Cargando el chat…</p>
          ) : (
            <ChatThread
              messages={chat.messages}
              streaming={chat.streaming}
              welcome={welcome}
              renderExtras={renderExtras}
              onRate={chat.rate}
              onEdit={(message, text) => void chat.send(text, [], message)}
            />
          )}
        </div>
        <div className="border-t pt-3 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
          <ChatComposer
            disabled={chat.streaming || chat.loading}
            suggestions={chat.messages.length ? [] : suggestions}
            onSend={(text, files) => void chat.send(text, files)}
            onUpload={noAttachments ? undefined : (file) => upload.mutateAsync(file)}
          />
        </div>
      </section>
    </div>
  );
}
