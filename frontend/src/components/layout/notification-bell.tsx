import { Bell, BellRing, ChefHat, CircleCheck, Receipt, ScanQrCode } from "lucide-react";

import { SidePanel } from "@/components/feedback/side-panel";
import { SoundToggle } from "@/components/layout/sound-toggle";
import { Button } from "@/components/ui/button";
import { notifications, useNotifications, type NotificationKind } from "@/lib/notifications";

const ICON: Record<NotificationKind, typeof Bell> = {
  call: BellRing,
  bill: Receipt,
  scan: ScanQrCode,
  order: ChefHat,
  ready: CircleCheck,
};

const timeFormat = new Intl.DateTimeFormat("es-PE", { hour: "2-digit", minute: "2-digit" });

export function NotificationBell() {
  const items = useNotifications();
  const unread = items.filter((item) => !item.read).length;

  return (
    <SidePanel
      title="Notificaciones"
      description="Llamados y pedidos de este turno."
      onOpenChange={(open) => !open && notifications.markAllRead()}
      trigger={
        <Button
          variant="outline"
          size="icon"
          className="relative size-11"
          aria-label={`Notificaciones (${unread} sin leer)`}
        >
          <Bell />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-flame px-1 text-[0.6875rem] font-bold text-white">
              {unread}
            </span>
          )}
        </Button>
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <SoundToggle />
          <Button variant="ghost" disabled={!items.length} onClick={notifications.clear}>
            Limpiar
          </Button>
        </div>
      }
    >
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin novedades por ahora.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const Icon = ICON[item.kind];
            return (
              <li key={item.id} className="flex items-center gap-3 rounded-md bg-muted p-3">
                <Icon className="size-5 shrink-0 text-flame" />
                <span
                  className={item.read ? "flex-1 text-sm" : "flex-1 text-sm font-bold text-ink"}
                >
                  {item.title}
                </span>
                <span className="text-xs text-muted-foreground">{timeFormat.format(item.at)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </SidePanel>
  );
}
