import { tableLink } from "./table-link";

describe("tableLink", () => {
  it("acepta el QR de una mesa, de cualquier dominio", () => {
    expect(tableLink("https://cocinia-web.app/r/demo/mesa/abc-123")).toBe("/r/demo/mesa/abc-123");
    expect(tableLink("/r/demo/mesa/abc-123/")).toBe("/r/demo/mesa/abc-123/");
  });

  it("rechaza otros códigos", () => {
    expect(tableLink("https://evil.com/login")).toBeNull();
    expect(tableLink("hola")).toBeNull();
    expect(tableLink("https://x.com/r/demo/mesa/a/../../admin")).toBeNull();
  });
});
