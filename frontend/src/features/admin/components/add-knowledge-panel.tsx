import { FilePlus2 } from "lucide-react";
import { useState } from "react";

import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAddDocument, useUploadDocument } from "@/features/admin/api-operator";

export const SOURCE_LABEL: Record<string, string> = {
  faq: "Preguntas frecuentes",
  politicas: "Políticas",
  documento: "Documentos",
  menu: "Carta (automática)",
};
type Source = "faq" | "politicas" | "documento";

export function AddKnowledgePanel() {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<Source>("faq");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const add = useAddDocument();
  const upload = useUploadDocument();
  const close = () => {
    setOpen(false);
    setTitle("");
    setText("");
  };

  return (
    <SidePanel
      wide
      open={open}
      onOpenChange={setOpen}
      title="Añadir información"
      description="El asistente la usará para responder (horarios, pagos, políticas, FAQs)."
      trigger={
        <Button className="min-h-11">
          <FilePlus2 />
          Añadir
        </Button>
      }
      footer={
        <Button
          size="lg"
          disabled={add.isPending || text.trim().length < 3}
          onClick={() => add.mutate({ source, title, text }, { onSuccess: close })}
        >
          Guardar texto
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label>Tipo</Label>
          <Select value={source} onValueChange={(v) => setSource(v as Source)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["faq", "politicas", "documento"] as Source[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {SOURCE_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="k-title">Título</Label>
          <Input
            id="k-title"
            placeholder="Ej. Formas de pago"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="k-text">Texto</Label>
          <Textarea
            id="k-text"
            rows={8}
            placeholder="Aceptamos efectivo, tarjetas y Yape…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <div className="rounded-md border border-dashed p-4 text-sm">
          <p className="mb-2 font-semibold text-ink">
            O sube un archivo (.txt, .md o .pdf, hasta 5 MB)
          </p>
          <Button asChild variant="soft" disabled={upload.isPending}>
            <label className="cursor-pointer">
              Elegir archivo
              <input
                type="file"
                accept=".txt,.md,.pdf"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) upload.mutate({ file, source }, { onSuccess: close });
                }}
              />
            </label>
          </Button>
        </div>
      </div>
    </SidePanel>
  );
}
