import { formatMs, percent, satisfaction } from "@/lib/metrics";

describe("métricas", () => {
  it("formatea la latencia", () => {
    expect(formatMs(null)).toBe("—");
    expect(formatMs(850)).toBe("850 ms");
    expect(formatMs(2340)).toBe("2,3 s");
  });

  it("calcula la satisfacción con los pulgares", () => {
    expect(satisfaction(0, 0)).toBe("—");
    expect(satisfaction(3, 1)).toBe("75 %");
  });

  it("muestra tasas como porcentaje con un decimal", () => {
    expect(percent(0.982)).toBe("98,2 %");
    expect(percent(1)).toBe("100 %");
    expect(percent(null)).toBe("—");
  });
});
