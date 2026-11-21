import { AnimatePresence, motion } from "motion/react";
import type { LucideIcon } from "lucide-react";

import { minutesSince } from "@/features/kitchen/lib/wait-time";
import { cn } from "@/lib/utils";

import type { BoardTile } from "../lib/board-tiles";

interface BoardColumnProps {
  title: string;
  icon: LucideIcon;
  tiles: BoardTile[];
  now: number;
  tone: "preparing" | "ready";
  empty: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function BoardColumn({ title, icon: Icon, tiles, now, tone, empty }: BoardColumnProps) {
  const ready = tone === "ready";
  return (
    <section
      aria-label={title}
      className={cn(
        "flex min-h-0 flex-col gap-4 rounded-xl border p-5",
        ready ? "border-success bg-card" : "bg-card",
      )}
    >
      <h2 className="flex items-center gap-3 text-2xl font-extrabold text-ink lg:text-3xl">
        <Icon className={cn("size-7", ready ? "text-success" : "text-primary-600")} />
        {title}
        <span className="ml-auto rounded-full bg-muted px-3 text-xl tabular-nums">
          {tiles.length}
        </span>
      </h2>
      {tiles.length === 0 && <p className="text-lg text-muted-foreground">{empty}</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
        <AnimatePresence initial={false} mode="popLayout">
          {tiles.map((tile) => (
            <motion.li
              key={tile.key}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg p-4 text-center",
                ready ? "bg-success text-white" : "bg-muted text-ink",
              )}
            >
              <span className="text-sm font-semibold opacity-80">Mesa</span>
              <span className="text-5xl leading-none font-extrabold tabular-nums lg:text-6xl">
                {tile.tableNumber ?? "?"}
              </span>
              <span className="text-sm font-medium opacity-80">
                {ready ? "Listo" : tile.queued ? "En cola" : "Preparando"} ·{" "}
                {minutesSince(tile.since, now)} min
                {tile.orders > 1 && ` · ${tile.orders} pedidos`}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}
