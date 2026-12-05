import { nextDays } from "./next-days";

describe("nextDays", () => {
  it("empieza hoy en Lima y sigue día a día", () => {
    const days = nextDays(3, new Date("2026-12-06T03:00:00Z"));
    expect(days.map((d) => d.iso)).toEqual(["2026-12-05", "2026-12-06", "2026-12-07"]);
    expect(days[0].weekday).toBe("Hoy");
    expect(days[1].weekday).toBe("Mañana");
    expect(days[2].day).toBe(7);
  });
});
