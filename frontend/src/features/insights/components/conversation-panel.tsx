import { Check, CircleAlert, ThumbsDown, ThumbsUp } from "lucide-react";

import { SidePanel } from "@/components/feedback/side-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { useConversation, type ConversationDetail } from "@/features/insights/api";
import { ACTOR_LABEL } from "@/features/insights/lib/format";
import { formatMs } from "@/lib/metrics";
import { cn } from "@/lib/utils";

type Item = ConversationDetail["items"][number];

function ToolItem({ item }: { item: Item }) {
  return (
    <li className="rounded-md border bg-muted/50 p-3 text-xs">
      <div className="mb-1 flex items-center gap-1.5 font-semibold text-ink">
        {item.ok ? (
          <Check className="size-3.5 text-success" />
        ) : (
          <CircleAlert className="size-3.5 text-danger" />
        )}
        {item.tool_name}
      </div>
      <pre className="whitespace-pre-wrap break-all text-muted-foreground">args: {item.args}</pre>
      {item.result && (
        <pre className="mt-1 line-clamp-4 whitespace-pre-wrap break-all text-muted-foreground">
          resultado: {item.result}
        </pre>
      )}
    </li>
  );
}

function MessageItem({ item }: { item: Item }) {
  const mine = item.role === "user";
  return (
    <li className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}>
      <div
        className={cn(
          "max-w-[90%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm",
          mine ? "bg-primary text-primary-foreground" : "border bg-card text-ink",
          item.error && "border-danger/40 text-danger",
        )}
      >
        {item.content}
      </div>
      {!mine && (
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          {item.error
            ? "Sin proveedor disponible"
            : `${item.provider ?? "—"} · ${formatMs(item.latency_ms)} · ${item.prompt_version ?? "—"}`}
          {item.failover && " · respaldo"}
          {item.rating === 1 && <ThumbsUp className="size-3.5 text-success" aria-label="Útil" />}
          {item.rating === -1 && (
            <ThumbsDown className="size-3.5 text-danger" aria-label="No útil" />
          )}
        </span>
      )}
    </li>
  );
}

interface ConversationPanelProps {
  id: string | null;
  onClose: () => void;
}

export function ConversationPanel({ id, onClose }: ConversationPanelProps) {
  const conversation = useConversation(id);
  const data = conversation.data;
  const subtitle = data
    ? `${ACTOR_LABEL[data.actor]}${data.table_number ? ` · Mesa ${data.table_number}` : ""}`
    : undefined;
  return (
    <SidePanel
      wide
      open={Boolean(id)}
      onOpenChange={(open) => !open && onClose()}
      title="Conversación"
      description={subtitle}
    >
      {!data ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12" />
          <Skeleton className="h-20" />
          <Skeleton className="h-12" />
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.items.map((item) =>
            item.role === "tool" ? (
              <ToolItem key={item.id} item={item} />
            ) : (
              <MessageItem key={item.id} item={item} />
            ),
          )}
        </ul>
      )}
    </SidePanel>
  );
}
