import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import type { FloorLevel } from "@/components/floor/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface FloorActionsProps {
  floor: FloorLevel | undefined;
  onAdd: () => void;
  onRename: (name: string) => void;
  onRemove: () => void;
}

export function FloorActions({ floor, onAdd, onRename, onRemove }: FloorActionsProps) {
  const [name, setName] = useState("");
  return (
    <div className="flex gap-1">
      <Button variant="outline" size="sm" className="h-9" onClick={onAdd}>
        <Plus />
        Piso
      </Button>
      {floor && (
        <>
          <Popover onOpenChange={(open) => open && setName(floor.name)}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9" aria-label="Renombrar piso">
                <Pencil />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64">
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (name.trim()) onRename(name.trim());
                }}
              >
                <Input
                  aria-label="Nombre del piso"
                  maxLength={40}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <Button type="submit" size="sm" className="h-9">
                  Listo
                </Button>
              </form>
            </PopoverContent>
          </Popover>
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="icon" className="size-9" aria-label="Quitar piso">
                <Trash2 />
              </Button>
            }
            title={`¿Quitar ${floor.name}?`}
            description="Se quitan también sus elementos (barra, paredes…). Si tiene mesas, muévelas o quítalas antes."
            confirmLabel="Quitar piso"
            onConfirm={onRemove}
          />
        </>
      )}
    </div>
  );
}
