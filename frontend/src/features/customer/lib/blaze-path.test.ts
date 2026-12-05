import { blazePath } from "./blaze-path";

const edge = { base: 600, reach: 300, tongues: 8, seed: 1 };
const commands = (d: string) => d.replace(/[^A-Z]/g, "");

describe("blazePath", () => {
  it("es estable y cambia entre fotogramas sin cambiar de forma", () => {
    expect(blazePath(edge, 0)).toBe(blazePath(edge, 0));
    expect(blazePath(edge, 1)).not.toBe(blazePath(edge, 0));
    // El morph de Motion necesita los mismos comandos en cada fotograma
    expect(commands(blazePath(edge, 1))).toBe(commands(blazePath(edge, 0)));
  });

  it("cierra la llamarada por el fondo del lienzo", () => {
    expect(blazePath(edge, 0)).toMatch(/L1000 1000 L0 1000Z$/);
    expect(commands(blazePath(edge, 0))).toBe(`M${"CC".repeat(8)}LLZ`);
  });
});
