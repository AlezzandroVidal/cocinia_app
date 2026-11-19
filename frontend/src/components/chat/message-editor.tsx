import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface MessageEditorProps {
  initial: string;
  onSave: (text: string) => void;
  onCancel: () => void;
}

export function MessageEditor({ initial, onSave, onCancel }: MessageEditorProps) {
  const [text, setText] = useState(initial);
  const value = text.trim();
  return (
    <form
      className="flex w-full max-w-[85%] flex-col gap-2 rounded-lg border bg-card p-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (value) onSave(value);
      }}
    >
      <Textarea
        autoFocus
        rows={2}
        maxLength={2000}
        value={text}
        aria-label="Editar mensaje"
        className="resize-none"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onCancel();
        }}
      />
      <p className="text-xs text-muted-foreground">
        Se reemplaza este mensaje y lo que vino después.
      </p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={!value}>
          Enviar
        </Button>
      </div>
    </form>
  );
}
