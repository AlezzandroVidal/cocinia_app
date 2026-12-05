import { LoaderCircle, Paperclip, SendHorizontal } from "lucide-react";
import { useState } from "react";

import { AttachmentChips } from "@/components/chat/attachment-chips";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Attachment } from "@/lib/agent/threads";

const MAX_TEXT = 2000;
const MAX_FILES = 3;
const ACCEPT = "image/jpeg,image/png,image/webp,.pdf,.txt,.md";

interface ChatComposerProps {
  disabled: boolean;
  suggestions: string[];
  onSend: (text: string, attachments: Attachment[]) => void;
  onUpload?: (file: File) => Promise<Attachment>;
}

export function ChatComposer({ disabled, suggestions, onSend, onUpload }: ChatComposerProps) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);

  const submit = (value: string) => {
    const message = value.trim() || (files.length ? "Revisa el archivo adjunto." : "");
    if (!message || disabled || uploading) return;
    onSend(message, files);
    setText("");
    setFiles([]);
  };

  const attach = async (file: File) => {
    if (!onUpload) return;
    setUploading(true);
    try {
      const uploaded = await onUpload(file);
      setFiles((current) => [...current, uploaded].slice(0, MAX_FILES));
    } catch {
      // El hook de subida ya avisa el error con un toast
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {suggestions.length > 0 && (
        // Una fila deslizable: apiladas ocupaban media pantalla en el celular
        <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={disabled}
              onClick={() => submit(suggestion)}
              className="min-h-9 shrink-0 rounded-full border bg-card px-3 py-1.5 text-sm whitespace-nowrap text-ink transition-colors hover:bg-muted disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
      <AttachmentChips
        attachments={files}
        onRemove={(index) => setFiles((current) => current.filter((_, i) => i !== index))}
      />
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit(text);
        }}
      >
        {onUpload && (
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            aria-disabled={uploading || files.length >= MAX_FILES}
          >
            <label aria-label="Adjuntar archivo" className="cursor-pointer">
              {uploading ? <LoaderCircle className="animate-spin" /> : <Paperclip />}
              <input
                type="file"
                accept={ACCEPT}
                className="sr-only"
                disabled={uploading || files.length >= MAX_FILES}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void attach(file);
                }}
              />
            </label>
          </Button>
        )}
        <Textarea
          rows={1}
          maxLength={MAX_TEXT}
          value={text}
          placeholder="Escribe tu pregunta o pedido…"
          aria-label="Mensaje para el asistente"
          className="max-h-32 min-h-11 resize-none rounded-lg"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit(text);
            }
          }}
        />
        <Button
          type="submit"
          size="icon"
          className="size-11 shrink-0"
          disabled={disabled || uploading || (!text.trim() && files.length === 0)}
          aria-label="Enviar"
        >
          <SendHorizontal />
        </Button>
      </form>
    </div>
  );
}
