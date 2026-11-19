import { MessagesSquare, ShoppingBag, ThumbsDown, ThumbsUp, Wrench } from "lucide-react";
import { useState } from "react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useConversations, type ActorRole } from "@/features/insights/api";
import { ConversationPanel } from "@/features/insights/components/conversation-panel";
import { ACTOR_LABEL } from "@/features/insights/lib/format";

const WHEN = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Lima",
});

export function ConversationList({ days }: { days: number }) {
  const [role, setRole] = useState<ActorRole | "all">("all");
  const [table, setTable] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const conversations = useConversations({
    days,
    role: role === "all" ? undefined : role,
    table: Number(table) || undefined,
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <Select value={role} onValueChange={(v) => setRole(v as ActorRole | "all")}>
          <SelectTrigger className="w-44" aria-label="Rol">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los roles</SelectItem>
            {Object.entries(ACTOR_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="number"
          min={1}
          inputMode="numeric"
          placeholder="Mesa"
          aria-label="Número de mesa"
          className="w-28"
          value={table}
          onChange={(e) => setTable(e.target.value)}
        />
      </div>
      {conversations.isError ? (
        <ErrorState onRetry={() => conversations.refetch()} />
      ) : conversations.isPending ? (
        <CardGridSkeleton count={3} />
      ) : conversations.data.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="Sin conversaciones"
          description="Prueba otro periodo o quita los filtros."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {conversations.data.map((c) => (
            <li key={c.id}>
              <Card
                role="button"
                tabIndex={0}
                onClick={() => setOpenId(c.id)}
                onKeyDown={(e) => e.key === "Enter" && setOpenId(c.id)}
                className="flex cursor-pointer flex-col gap-2 p-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">{ACTOR_LABEL[c.actor]}</Badge>
                    {c.table_number && <span>Mesa {c.table_number}</span>}
                    <span>{WHEN.format(new Date(c.created_at))}</span>
                  </div>
                  <p className="mt-1 truncate font-medium text-ink">{c.first_message}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MessagesSquare className="size-3.5" /> {c.messages}
                  </span>
                  <span className="flex items-center gap-1">
                    <Wrench className="size-3.5" /> {c.tools}
                  </span>
                  {c.thumbs_up > 0 && (
                    <ThumbsUp className="size-3.5 text-success" aria-label="Útil" />
                  )}
                  {c.thumbs_down > 0 && (
                    <ThumbsDown className="size-3.5 text-danger" aria-label="No útil" />
                  )}
                  {c.errors > 0 && (
                    <Badge variant="destructive">
                      {c.errors === 1 ? "1 error" : `${c.errors} errores`}
                    </Badge>
                  )}
                  {c.bot_order && (
                    <Badge className="gap-1">
                      <ShoppingBag className="size-3" /> Pidió por el bot
                    </Badge>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <ConversationPanel id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
