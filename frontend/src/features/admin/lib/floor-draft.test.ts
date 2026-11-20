import type { FloorTable } from "@/components/floor/types";
import {
  TABLE_PRESETS,
  addFloor,
  onFloor,
  removeFloor,
  renameFloor,
  addElement,
  addTable,
  duplicateItem,
  duplicatedNumbers,
  freeSpot,
  isNew,
  removeItem,
  rotate,
  toPayload,
  updateItem,
  type FloorDraft,
} from "@/features/admin/lib/floor-draft";

const saved: FloorTable = {
  id: "t1",
  number: 1,
  seats: 4,
  shape: "square",
  pos_x: 30,
  pos_y: 30,
  width: 90,
  height: 90,
};
const ground = { id: "f1", name: "Primer piso", level: 0 };
const empty: FloorDraft = {
  floors: [ground],
  tables: [{ ...saved, floor_id: "f1" }],
  elements: [],
};

describe("borrador del plano", () => {
  it("agrega una mesa con el siguiente número en un hueco libre", () => {
    const [draft, id] = addTable(empty, TABLE_PRESETS[3], "f1");
    const table = draft.tables.find((t) => t.id === id)!;
    expect(isNew(id)).toBe(true);
    expect(table).toMatchObject({ number: 2, seats: 6, shape: "round" });
    expect(
      table.pos_x >= saved.pos_x + saved.width || table.pos_y >= saved.pos_y + saved.height,
    ).toBe(true);
    expect(freeSpot(empty, "f2", 90, 90)).toEqual({ x: 30, y: 30 });
  });

  it("duplica, edita, gira y quita mesas y elementos", () => {
    const [withBar, barId] = addElement(empty, "bar", "f1");
    const [copied, copyId] = duplicateItem(withBar, "t1");
    expect(copied.tables.find((t) => t.id === copyId)?.number).toBe(2);
    const edited = updateItem(copied, barId, {
      label: "Barra principal",
      rotation: rotate(0, -90),
    });
    expect(edited.elements[0]).toMatchObject({ label: "Barra principal", rotation: 270 });
    expect(removeItem(edited, barId).elements).toEqual([]);
  });

  it("arma el cuerpo para la API sin ids temporales", () => {
    const [withFloor, floorId] = addFloor(empty);
    const [draft] = addTable(withFloor, TABLE_PRESETS[0], floorId);
    const payload = toPayload(draft);
    expect(payload.floors.map((f) => f.name)).toEqual(["Primer piso", "Piso 2"]);
    expect(payload.tables.map((t) => [t.id, t.floor])).toEqual([
      ["t1", "f1"],
      [null, floorId],
    ]);
    expect(payload.tables[0]).toMatchObject({ area: "indoor", rotation: 0 });
  });

  it("solo quita pisos vacíos y nunca el último", () => {
    const [withFloor, floorId] = addFloor(empty);
    const [withBar] = addElement(withFloor, "stairs", floorId);
    expect(removeFloor(withBar, floorId)?.elements).toEqual([]);
    expect(removeFloor(withBar, "f1")).toBeNull();
    expect(removeFloor(empty, "f1")).toBeNull();
    expect(renameFloor(empty, "f1", "Terraza").floors[0].name).toBe("Terraza");
    expect(onFloor(withBar.elements, floorId)).toHaveLength(1);
  });

  it("detecta números repetidos", () => {
    expect(
      duplicatedNumbers([saved, { ...saved, id: "t2" }, { ...saved, id: "t3", number: 3 }]),
    ).toEqual([1]);
  });
});
