import type { MenuItem } from "@/lib/resources/menu";

import { filterMenu } from "./menu-filter";
import { headlineStatus, stepIndex } from "./order-steps";
import { clearTableSession, loadTableSession, saveTableSession } from "./table-session";

const item = (name: string, category_id: string, allergens: string[]) =>
  ({ id: name, name, category_id, allergens }) as MenuItem;
const menu = [
  item("Lomo", "fondo", ["soya", "gluten"]),
  item("Ceviche", "entradas", ["pescado"]),
  item("Chicha", "bebidas", []),
];

describe("filterMenu", () => {
  it("excluye platos con cualquiera de los alérgenos a evitar", () => {
    expect(filterMenu(menu, "all", ["gluten"], "all").map((i) => i.name)).toEqual([
      "Ceviche",
      "Chicha",
    ]);
  });

  it("combina categoría y alergias", () => {
    expect(filterMenu(menu, "entradas", ["pescado"], "all")).toEqual([]);
  });
});

describe("stepIndex", () => {
  it("ordena los estados visibles para el comensal", () => {
    expect(stepIndex("pending")).toBe(0);
    expect(stepIndex("served")).toBe(3);
    expect(stepIndex("cancelled")).toBe(-1);
  });
});

describe("table session", () => {
  const session = { token: "t", tableNumber: 4, restaurantName: "Demo" };

  it("guarda y recupera por restaurante", () => {
    saveTableSession("demo", { ...session, expiresAt: "2999-01-01T00:00:00Z" });
    expect(loadTableSession("demo")?.tableNumber).toBe(4);
    expect(loadTableSession("otro")).toBeNull();
    clearTableSession("demo");
    expect(loadTableSession("demo")).toBeNull();
  });

  it("descarta sesiones vencidas", () => {
    saveTableSession("demo", { ...session, expiresAt: "2000-01-01T00:00:00Z" });
    expect(loadTableSession("demo")).toBeNull();
  });
});

describe("headlineStatus", () => {
  it("muestra lo más urgente para el comensal", () => {
    expect(headlineStatus(["served", "preparing", "ready"])).toBe("ready");
    expect(headlineStatus(["served", "pending"])).toBe("pending");
    expect(headlineStatus(["served"])).toBe("served");
    expect(headlineStatus([])).toBeNull();
  });
});
