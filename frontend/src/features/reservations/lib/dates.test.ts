import { localDay, localTime } from "./dates";

describe("fechas de Lima", () => {
  it("una reserva de las 20:00 en Lima se guarda en UTC y se muestra en hora local", () => {
    expect(localTime("2026-11-21T01:00:00+00:00")).toBe("20:00");
  });

  it("el día local no salta al siguiente por la diferencia horaria", () => {
    expect(localDay(new Date("2026-11-21T02:00:00Z"))).toBe("2026-11-20");
  });
});
