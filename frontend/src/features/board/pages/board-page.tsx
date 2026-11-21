import { CircleCheckBig, Flame, Maximize, Minimize } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { CardGridSkeleton } from "@/components/feedback/card-grid-skeleton";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { localTime } from "@/lib/dates";
import { useOrders } from "@/lib/resources/orders";
import { useNow } from "@/lib/use-now";

import { BoardColumn } from "../components/board-column";
import { boardTiles } from "../lib/board-tiles";

const ACTIVE = ["pending", "preparing", "ready"] as const;

export function BoardPage() {
  const now = useNow();
  const orders = useOrders(ACTIVE);
  const screen = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void screen.current?.requestFullscreen();
  };

  if (orders.isError) return <ErrorState onRetry={() => orders.refetch()} />;
  if (orders.isPending) return <CardGridSkeleton count={2} />;

  const tiles = boardTiles(orders.data);

  return (
    <div ref={screen} className="flex min-h-[calc(100dvh-8rem)] flex-col gap-5 bg-canvas p-1">
      <header className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold text-ink">Pantalla de turnos</h1>
          <p className="text-sm text-muted-foreground">
            Se actualiza sola. Ideal para una TV en cocina o en el pase.
          </p>
        </div>
        <span className="text-3xl font-extrabold text-ink tabular-nums">
          {localTime(new Date(now).toISOString())}
        </span>
        <Button variant="outline" className="min-h-11" onClick={toggleFullscreen}>
          {fullscreen ? <Minimize /> : <Maximize />}
          {fullscreen ? "Salir" : "Pantalla completa"}
        </Button>
      </header>
      <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-2">
        <BoardColumn
          title="En preparación"
          icon={Flame}
          tone="preparing"
          tiles={tiles.preparing}
          now={now}
          empty="Nada en cocina."
        />
        <BoardColumn
          title="Listo para servir"
          icon={CircleCheckBig}
          tone="ready"
          tiles={tiles.ready}
          now={now}
          empty="Nada esperando."
        />
      </div>
    </div>
  );
}
