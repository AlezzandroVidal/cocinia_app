import { useState } from "react";

import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAnswerQuestion, type Unanswered } from "@/features/insights/api";

interface AnswerPanelProps {
  question: Unanswered | null;
  onClose: () => void;
}

export function AnswerPanel({ question, onClose }: AnswerPanelProps) {
  const [answer, setAnswer] = useState("");
  const save = useAnswerQuestion();
  const close = () => {
    setAnswer("");
    onClose();
  };

  return (
    <SidePanel
      wide
      open={Boolean(question)}
      onOpenChange={(open) => !open && close()}
      title="Responder como FAQ"
      description="Se guarda en la base de conocimiento y el asistente la usará desde la próxima conversación."
      footer={
        <Button
          size="lg"
          disabled={save.isPending || answer.trim().length < 3 || !question}
          onClick={() => question && save.mutate({ id: question.id, answer }, { onSuccess: close })}
        >
          Guardar respuesta
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-lg bg-muted p-4">
          <p className="text-xs text-muted-foreground">Pregunta del comensal</p>
          <p className="font-medium text-ink">{question?.question}</p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="faq-answer">Respuesta</Label>
          <Textarea
            id="faq-answer"
            rows={6}
            placeholder="Ej. Sí, aceptamos mascotas pequeñas en la terraza."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
        </div>
      </div>
    </SidePanel>
  );
}
