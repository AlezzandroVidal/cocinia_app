import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { OrderStatus } from "@/lib/resources/orders";
import { useTables } from "@/lib/resources/tables";
import { cn } from "@/lib/utils";

export interface StatusFilter {
  label: string;
  statuses: OrderStatus[];
}

export const STATUS_FILTERS: StatusFilter[] = [
  { label: "Todos", statuses: [] },
  { label: "Servidos", statuses: ["served"] },
  { label: "En curso", statuses: ["pending", "preparing", "ready"] },
  { label: "Cancelados", statuses: ["cancelled"] },
];
const ALL_TABLES = "all";

interface HistoryFiltersProps {
  status: StatusFilter;
  tableId: string | null;
  onStatus: (status: StatusFilter) => void;
  onTable: (tableId: string | null) => void;
}

export function HistoryFilters({ status, tableId, onStatus, onTable }: HistoryFiltersProps) {
  const tables = useTables().data ?? [];
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="scrollbar-none flex max-w-full gap-1 overflow-x-auto rounded-full border bg-muted p-1">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={filter === status}
            onClick={() => onStatus(filter)}
            className={cn(
              "min-h-9 shrink-0 rounded-full px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-ink",
              filter === status &&
                "bg-background text-primary-600 shadow-card hover:text-primary-600",
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <Select
        value={tableId ?? ALL_TABLES}
        onValueChange={(value) => onTable(value === ALL_TABLES ? null : value)}
      >
        <SelectTrigger className="min-h-11 w-44 rounded-full" aria-label="Filtrar por mesa">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_TABLES}>Todas las mesas</SelectItem>
          {tables.map((table) => (
            <SelectItem key={table.id} value={table.id}>
              Mesa {table.number}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
