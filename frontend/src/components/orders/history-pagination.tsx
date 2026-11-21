import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

import { Button } from "@/components/ui/button";

interface HistoryPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

export function HistoryPagination({ page, pageSize, total, onChange }: HistoryPaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);
  const controls = [
    { label: "Primera página", icon: ChevronsLeft, target: 0, disabled: page === 0 },
    { label: "Página anterior", icon: ChevronLeft, target: page - 1, disabled: page === 0 },
    {
      label: "Página siguiente",
      icon: ChevronRight,
      target: page + 1,
      disabled: page >= pages - 1,
    },
    { label: "Última página", icon: ChevronsRight, target: pages - 1, disabled: page >= pages - 1 },
  ];

  const renderControl = ({ label, icon: Icon, target, disabled }: (typeof controls)[number]) => (
    <Button
      key={label}
      variant="outline"
      size="icon"
      className="size-9"
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(target)}
    >
      <Icon />
    </Button>
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span className="tabular-nums">
        {from}–{to} de {total} pedidos
      </span>
      <div className="flex items-center gap-1">
        {controls.slice(0, 2).map(renderControl)}
        <span className="min-w-24 text-center font-semibold text-ink tabular-nums">
          Página {page + 1} de {pages}
        </span>
        {controls.slice(2).map(renderControl)}
      </div>
    </div>
  );
}
