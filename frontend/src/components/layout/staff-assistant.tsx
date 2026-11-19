import { useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";

import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatThread } from "@/components/chat/chat-thread";
import { ConfirmActionCard } from "@/components/chat/confirm-action-card";
import { DishStrip } from "@/components/chat/dish-strip";
import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import { useAgentChat } from "@/lib/agent/use-agent-chat";
import type { StaffProfile } from "@/lib/auth/api";
import type { StaffRole } from "@/lib/auth/roles";

const SUGGESTIONS: Record<StaffRole, string[]> = {
  waiter: ["¿Cómo va el salón?", "¿Qué pedidos están listos?", "Se acabó la chicha morada"],
  kitchen: ["¿Qué pedidos tengo pendientes?", "Empiezo la mesa 4", "Se acabó el ceviche"],
  admin: ["¿Cómo va el servicio?", "Crea 2 mesas de 4 asientos", "¿Quiénes están en el personal?"],
};

export function StaffAssistant({ profile }: { profile: StaffProfile }) {
  const queryClient = useQueryClient();
  const refreshAll = () => queryClient.invalidateQueries();
  const chat = useAgentChat({
    storageKey: `cocinia:chat:staff:${profile.id}`,
    onOrderChange: refreshAll,
  });

  return (
    <SidePanel
      wide
      title="Asistente"
      description="Pídelo en palabras: el asistente consulta y actúa; lo sensible lo confirmas tú."
      trigger={
        <Button variant="soft" className="min-h-11">
          <Sparkles />
          <span className="hidden sm:inline">Asistente</span>
        </Button>
      }
      footer={
        <ChatComposer
          disabled={chat.streaming}
          suggestions={SUGGESTIONS[profile.role]}
          onSend={chat.send}
        />
      }
    >
      <ChatThread
        messages={chat.messages}
        streaming={chat.streaming}
        onRate={chat.rate}
        welcome={`Hola, ${profile.fullName.split(" ")[0]}. ¿En qué te ayudo?`}
        renderExtras={(message) => (
          <>
            {message.dishes.length > 0 && <DishStrip dishes={message.dishes} />}
            {message.actions.map((action) => (
              <ConfirmActionCard
                key={action.path + action.title}
                action={action}
                onDone={refreshAll}
              />
            ))}
          </>
        )}
      />
    </SidePanel>
  );
}
