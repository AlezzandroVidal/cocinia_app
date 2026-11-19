import { MessageSquare, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { Thread } from "@/lib/agent/threads";
import { cn } from "@/lib/utils";

interface ThreadListProps {
  threads?: Thread[];
  loading: boolean;
  error: boolean;
  activeId?: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onHide: (id: string) => void;
}

const dateFormat = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short" });

export function ThreadList(props: ThreadListProps) {
  const { threads, loading, error, activeId, onSelect, onNew, onRename, onHide } = props;
  const [renaming, setRenaming] = useState<string | null>(null);

  return (
    <nav className="flex h-full flex-col gap-3" aria-label="Chats anteriores">
      <Button variant="soft" className="min-h-11 justify-start" onClick={onNew}>
        <Plus />
        Chat nuevo
      </Button>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : error ? (
          <p className="px-2 text-sm text-danger">No pude cargar tus chats.</p>
        ) : !threads?.length ? (
          <p className="px-2 text-sm text-muted-foreground">Aún no tienes chats guardados.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {threads.map((thread) => (
              <li
                key={thread.id}
                className={cn(
                  "group flex items-center gap-1 rounded-md pr-1",
                  thread.id === activeId ? "bg-primary-50" : "hover:bg-muted",
                )}
              >
                {renaming === thread.id ? (
                  <form
                    className="flex-1 p-1"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const title = new FormData(event.currentTarget)
                        .get("title")
                        ?.toString()
                        .trim();
                      if (title) onRename(thread.id, title);
                      setRenaming(null);
                    }}
                  >
                    <Input
                      name="title"
                      autoFocus
                      maxLength={80}
                      defaultValue={thread.title}
                      aria-label="Nuevo nombre del chat"
                      onBlur={() => setRenaming(null)}
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelect(thread.id)}
                    aria-current={thread.id === activeId ? "true" : undefined}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-2 text-left"
                  >
                    <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-ink">{thread.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {dateFormat.format(new Date(thread.updated_at))}
                      </span>
                    </span>
                  </button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      aria-label={`Opciones de «${thread.title}»`}
                    >
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setRenaming(thread.id)}>
                      <Pencil />
                      Renombrar
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onSelect={() => onHide(thread.id)}>
                      <Trash2 />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>
        )}
      </div>
    </nav>
  );
}
