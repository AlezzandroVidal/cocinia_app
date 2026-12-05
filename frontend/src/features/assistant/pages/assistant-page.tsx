import { useQueryClient } from "@tanstack/react-query";

import { Fueguito } from "@/components/brand/fueguito";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { ConfirmActionCard } from "@/components/chat/confirm-action-card";
import { ChatChart } from "@/components/chat/chat-chart";
import { DishStrip } from "@/components/chat/dish-strip";
import { useAgentChat } from "@/lib/agent/use-agent-chat";
import type { StaffRole } from "@/lib/auth/roles";
import { useStaffProfile } from "@/lib/auth/use-staff-profile";

const SUGGESTIONS: Record<StaffRole, string[]> = {
  waiter: ["¿Cómo va el salón?", "¿Qué pedidos están listos?", "Se acabó la chicha morada"],
  kitchen: ["¿Qué pedidos tengo pendientes?", "Empiezo la mesa 4", "Se acabó el ceviche"],
  admin: [
    "¿Cómo va el servicio?",
    "¿Cuánto vendimos esta semana?",
    "Crea 2 mesas de 4 asientos",
    "Guarda el archivo adjunto como política",
  ],
};

export function AssistantPage() {
  const profile = useStaffProfile().data;
  const queryClient = useQueryClient();
  const refreshAll = () => queryClient.invalidateQueries();
  const scope = `cocinia:chat:staff:${profile?.id ?? "anon"}`;
  const chat = useAgentChat({ storageKey: scope, onOrderChange: refreshAll });

  return (
    <div className="h-[calc(100dvh-7.5rem)] min-h-[28rem] rounded-xl bg-card p-4 shadow-card">
      <ChatWorkspace
        chat={chat}
        scope={scope}
        header={
          <div className="flex items-center gap-2">
            <Fueguito pose="laptop" className="h-11 w-auto shrink-0" />
            <div className="min-w-0">
              <h1 className="font-extrabold text-ink">Fueguito</h1>
              <p className="truncate text-xs text-muted-foreground">
                Consulta y actúa en el sistema; lo sensible lo confirmas tú.
              </p>
            </div>
          </div>
        }
        welcome={`¡Hola${profile ? `, ${profile.fullName.split(" ")[0]}` : ""}! Soy Fueguito. ¿En qué te ayudo? Puedes adjuntar fotos, PDF o notas.`}
        suggestions={profile ? SUGGESTIONS[profile.role] : []}
        renderExtras={(message) => (
          <>
            {message.dishes.length > 0 && <DishStrip dishes={message.dishes} />}
            {message.charts.map((chart, index) => (
              <ChatChart key={`${chart.title}-${index}`} chart={chart} />
            ))}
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
    </div>
  );
}
