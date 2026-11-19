import { SendHorizontal } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const MAX_TEXT = 2000;

interface ChatComposerProps {
  disabled: boolean;
  suggestions: string[];
  onSend: (text: string) => void;
}

export function ChatComposer({ disabled, suggestions, onSend }: ChatComposerProps) {
  const [text, setText] = useState("");
  const submit = (value: string) => {
    const message = value.trim();
    if (!message || disabled) return;
    onSend(message);
    setText("");
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => submit(suggestion)}
            className="shrink-0 rounded-full border bg-card px-3 py-1.5 text-sm text-ink transition-colors hover:bg-muted disabled:opacity-50"
          >
            {suggestion}
          </button>
        ))}
      </div>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit(text);
        }}
      >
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
          disabled={disabled || !text.trim()}
          aria-label="Enviar"
        >
          <SendHorizontal />
        </Button>
      </form>
    </div>
  );
}
