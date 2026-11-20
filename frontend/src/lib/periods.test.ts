import { periodLabel, periodQuery, samePeriod, shiftDay } from "@/lib/periods";

describe("periodos", () => {
  it("mueve días sin saltos por zona horaria ni fin de mes", () => {
    expect(shiftDay("2026-11-30", 1)).toBe("2026-12-01");
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("arma la consulta y la etiqueta", () => {
    const period = { start: "2026-11-01", end: "2026-11-07" };
    expect(periodQuery(period)).toBe("start=2026-11-01&end=2026-11-07");
    expect(periodLabel(period)).toMatch(/1 nov.*7 nov/);
    expect(periodLabel({ start: "2026-11-01", end: "2026-11-01" })).not.toContain("–");
    expect(samePeriod(period, { ...period })).toBe(true);
  });
});
