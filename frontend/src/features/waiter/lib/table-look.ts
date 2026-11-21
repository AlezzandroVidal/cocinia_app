import type { TableLook } from "@/components/floor/types";
import type { TableState } from "@/features/waiter/lib/table-status";
import type { FloorTheme } from "@/lib/floor/theme";

export function tableLook(state: TableState, theme: FloorTheme): TableLook {
  switch (state) {
    case "free":
      return { fill: theme.card, stroke: theme.line, text: theme.mutedForeground };
    case "occupied":
      return { fill: theme.primarySoft, stroke: theme.primary, text: theme.primaryStrong };
    case "check":
      return { fill: theme.card, stroke: theme.flame, text: theme.flame };
    case "waiter":
      return { fill: theme.flame, stroke: theme.flame, text: theme.card };
    case "bill":
      return { fill: theme.ink, stroke: theme.ink, text: theme.card };
  }
}
