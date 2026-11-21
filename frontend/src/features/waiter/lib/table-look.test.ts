import type { FloorTheme } from "@/lib/floor/theme";

import { tableLook } from "./table-look";

const theme = new Proxy({}, { get: (_, token) => String(token) }) as FloorTheme;

describe("tableLook", () => {
  it("cada estado tiene un color distinto y legible", () => {
    expect(tableLook("free", theme).fill).toBe("card");
    expect(tableLook("occupied", theme).fill).toBe("primarySoft");
    expect(tableLook("waiter", theme)).toEqual({ fill: "flame", stroke: "flame", text: "card" });
    expect(tableLook("bill", theme).fill).toBe("ink");
    expect(tableLook("check", theme)).toEqual({ fill: "card", stroke: "flame", text: "flame" });
  });
});
