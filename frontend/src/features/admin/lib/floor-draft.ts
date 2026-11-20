import type {
  BoxPatch,
  ElementKind,
  FloorElement,
  FloorLevel,
  FloorTable,
} from "@/components/floor/types";
import type { Schemas } from "@/lib/api";
import { ELEMENTS } from "@/lib/floor/elements";
import { PLAN_HEIGHT, PLAN_WIDTH, clampToPlan } from "@/lib/floor/geometry";

export interface FloorDraft {
  floors: FloorLevel[];
  tables: FloorTable[];
  elements: FloorElement[];
}

export interface TablePreset {
  label: string;
  shape: FloorTable["shape"];
  seats: number;
  width: number;
  height: number;
}

export const TABLE_PRESETS: TablePreset[] = [
  { label: "Cuadrada · 2", shape: "square", seats: 2, width: 70, height: 70 },
  { label: "Cuadrada · 4", shape: "square", seats: 4, width: 90, height: 90 },
  { label: "Redonda · 4", shape: "round", seats: 4, width: 100, height: 100 },
  { label: "Redonda · 6", shape: "round", seats: 6, width: 130, height: 130 },
  { label: "Rectangular · 6", shape: "square", seats: 6, width: 170, height: 90 },
  { label: "Rectangular · 8", shape: "square", seats: 8, width: 220, height: 90 },
];

const NEW = "new-";
let created = 0;
const tempId = () => `${NEW}${Date.now().toString(36)}-${created++}`;
export const isNew = (id: string) => id.startsWith(NEW);

type Item = FloorTable | FloorElement;

/** Lo que está en un piso; lo que no tiene piso cuenta como el primero. */
export function onFloor<T extends { floor_id?: string | null }>(
  items: T[],
  floorId: string,
  first?: string,
) {
  return items.filter((i) => (i.floor_id ?? first) === floorId);
}

export function addFloor(draft: FloorDraft): [FloorDraft, string] {
  const level = draft.floors.reduce((max, f) => Math.max(max, f.level), -1) + 1;
  const floor = { id: tempId(), name: `Piso ${level + 1}`, level };
  return [{ ...draft, floors: [...draft.floors, floor] }, floor.id];
}

export function renameFloor(draft: FloorDraft, id: string, name: string): FloorDraft {
  return { ...draft, floors: draft.floors.map((f) => (f.id === id ? { ...f, name } : f)) };
}

/** Un piso se quita con sus elementos; si tiene mesas hay que moverlas o quitarlas antes. */
export function removeFloor(draft: FloorDraft, id: string): FloorDraft | null {
  if (draft.floors.length <= 1 || draft.tables.some((t) => t.floor_id === id)) return null;
  return {
    floors: draft.floors.filter((f) => f.id !== id),
    tables: draft.tables,
    elements: draft.elements.filter((e) => e.floor_id !== id),
  };
}
const all = (draft: FloorDraft): Item[] => [...draft.tables, ...draft.elements];

export function nextNumber(tables: FloorTable[]) {
  return tables.reduce((max, t) => Math.max(max, t.number), 0) + 1;
}

const overlaps = (a: Item, x: number, y: number, w: number, h: number) =>
  x < a.pos_x + a.width && a.pos_x < x + w && y < a.pos_y + a.height && a.pos_y < y + h;

/** Primer hueco libre recorriendo el plano por filas; si no hay, el centro. */
export function freeSpot(draft: FloorDraft, floorId: string, width: number, height: number) {
  const tables = onFloor(draft.tables, floorId);
  for (let y = 30; y + height <= PLAN_HEIGHT; y += 30) {
    for (let x = 30; x + width <= PLAN_WIDTH; x += 30) {
      if (!tables.some((t) => overlaps(t, x - 25, y - 25, width + 50, height + 50)))
        return { x, y };
    }
  }
  return clampToPlan((PLAN_WIDTH - width) / 2, (PLAN_HEIGHT - height) / 2, width, height);
}

export function addTable(
  draft: FloorDraft,
  preset: TablePreset,
  floorId: string,
): [FloorDraft, string] {
  const { x, y } = freeSpot(draft, floorId, preset.width, preset.height);
  const table: FloorTable = {
    id: tempId(),
    floor_id: floorId,
    number: nextNumber(draft.tables),
    seats: preset.seats,
    shape: preset.shape,
    area: "indoor",
    pos_x: x,
    pos_y: y,
    width: preset.width,
    height: preset.height,
    rotation: 0,
  };
  return [{ ...draft, tables: [...draft.tables, table] }, table.id];
}

export function addElement(
  draft: FloorDraft,
  kind: ElementKind,
  floorId: string,
): [FloorDraft, string] {
  const { width, height, label } = ELEMENTS[kind];
  const position = clampToPlan((PLAN_WIDTH - width) / 2, (PLAN_HEIGHT - height) / 2, width, height);
  const element: FloorElement = {
    id: tempId(),
    floor_id: floorId,
    kind,
    label: kind === "wall" || kind === "window" ? null : label,
    pos_x: position.x,
    pos_y: position.y,
    width,
    height,
    rotation: 0,
  };
  return [{ ...draft, elements: [...draft.elements, element] }, element.id];
}

export function updateItem(
  draft: FloorDraft,
  id: string,
  patch: BoxPatch & Partial<FloorTable> & Partial<FloorElement>,
): FloorDraft {
  const apply = <T extends Item>(item: T): T => (item.id === id ? { ...item, ...patch } : item);
  return { ...draft, tables: draft.tables.map(apply), elements: draft.elements.map(apply) };
}

export function removeItem(draft: FloorDraft, id: string): FloorDraft {
  return {
    ...draft,
    tables: draft.tables.filter((t) => t.id !== id),
    elements: draft.elements.filter((e) => e.id !== id),
  };
}

export function duplicateItem(draft: FloorDraft, id: string): [FloorDraft, string] {
  const source = all(draft).find((i) => i.id === id);
  if (!source) return [draft, id];
  const position = clampToPlan(source.pos_x + 30, source.pos_y + 30, source.width, source.height);
  const copy = { ...source, id: tempId(), pos_x: position.x, pos_y: position.y };
  if ("number" in copy) {
    const table = { ...copy, number: nextNumber(draft.tables) } as FloorTable;
    return [{ ...draft, tables: [...draft.tables, table] }, table.id];
  }
  return [{ ...draft, elements: [...draft.elements, copy as FloorElement] }, copy.id];
}

export function rotate(rotation: number | undefined, by: number) {
  return ((((rotation ?? 0) + by) % 360) + 360) % 360;
}

export function toPayload(draft: FloorDraft): Schemas["FloorIn"] {
  const first = draft.floors[0]?.id ?? "";
  return {
    floors: draft.floors.map((f) => ({ key: f.id, name: f.name, level: f.level })),
    tables: draft.tables.map((t) => ({
      id: isNew(t.id) ? null : t.id,
      floor: t.floor_id ?? first,
      number: t.number,
      seats: t.seats,
      shape: t.shape,
      area: t.area ?? "indoor",
      pos_x: t.pos_x,
      pos_y: t.pos_y,
      width: t.width,
      height: t.height,
      rotation: t.rotation ?? 0,
    })),
    elements: draft.elements.map((e) => ({
      floor: e.floor_id ?? first,
      kind: e.kind,
      label: e.label || null,
      pos_x: e.pos_x,
      pos_y: e.pos_y,
      width: e.width,
      height: e.height,
      rotation: e.rotation ?? 0,
    })),
  };
}

export function duplicatedNumbers(tables: FloorTable[]) {
  const seen = new Set<number>();
  return [...new Set(tables.map((t) => t.number).filter((n) => seen.size === seen.add(n).size))];
}
