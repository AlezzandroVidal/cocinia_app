import { FileText, ImageIcon, X } from "lucide-react";

import type { ChatAttachment } from "@/lib/agent/chat-state";
import { cn } from "@/lib/utils";

interface AttachmentChipsProps {
  attachments: ChatAttachment[];
  onRemove?: (index: number) => void;
  inverted?: boolean;
}

export function AttachmentChips({ attachments, onRemove, inverted }: AttachmentChipsProps) {
  if (attachments.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Archivos adjuntos">
      {attachments.map((file, index) => {
        const Icon = file.kind === "image" ? ImageIcon : FileText;
        return (
          <li
            key={`${file.name}-${index}`}
            className={cn(
              "flex max-w-56 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs",
              inverted ? "bg-primary-foreground/15" : "border bg-card text-ink",
            )}
          >
            <Icon className="size-3.5 shrink-0" />
            <span className="truncate">{file.name}</span>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(index)}
                aria-label={`Quitar ${file.name}`}
                className="-mr-1 rounded-full p-0.5 hover:bg-muted"
              >
                <X className="size-3" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
