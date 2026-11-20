import { LayoutGrid, Plus, RotateCcw, Save } from "lucide-react";

import type { ElementKind } from "@/components/floor/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LayoutPhotoButton } from "@/features/admin/components/layout-photo-button";
import { TABLE_PRESETS, type TablePreset } from "@/features/admin/lib/floor-draft";
import type { ProposedTable } from "@/features/admin/lib/layout-proposals";
import { ELEMENT_KINDS, ELEMENTS } from "@/lib/floor/elements";

interface FloorToolbarProps {
  dirty: boolean;
  saving: boolean;
  invalid: boolean;
  onAddTable: (preset: TablePreset) => void;
  onAddElement: (kind: ElementKind) => void;
  onPropose: (tables: ProposedTable[]) => void;
  onDiscard: () => void;
  onSave: () => void;
}

export function FloorToolbar(props: FloorToolbarProps) {
  return (
    <Card className="flex flex-wrap items-center gap-2 p-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>
            <Plus />
            Mesa
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Forma y sillas</DropdownMenuLabel>
          {TABLE_PRESETS.map((preset) => (
            <DropdownMenuItem key={preset.label} onSelect={() => props.onAddTable(preset)}>
              {preset.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="soft">
            <LayoutGrid />
            Elemento
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Del salón</DropdownMenuLabel>
          {ELEMENT_KINDS.map((kind) => (
            <DropdownMenuItem key={kind} onSelect={() => props.onAddElement(kind)}>
              {ELEMENTS[kind].label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <LayoutPhotoButton onPropose={props.onPropose} />
      <div className="ml-auto flex gap-2">
        <Button variant="ghost" disabled={!props.dirty} onClick={props.onDiscard}>
          <RotateCcw />
          Descartar
        </Button>
        <Button disabled={!props.dirty || props.saving || props.invalid} onClick={props.onSave}>
          <Save />
          Guardar plano
        </Button>
      </div>
    </Card>
  );
}
