import { minutesSince, waitLevel } from "./wait-time";

describe("wait time", () => {
  it("cuenta minutos completos", () => {
    const now = Date.parse("2026-11-18T20:15:30Z");
    expect(minutesSince("2026-11-18T20:00:00Z", now)).toBe(15);
  });

  it("nunca es negativo con relojes desfasados", () => {
    expect(minutesSince("2026-11-18T21:00:00Z", Date.parse("2026-11-18T20:00:00Z"))).toBe(0);
  });

  it.each([
    [0, "normal"],
    [9, "normal"],
    [10, "warning"],
    [19, "warning"],
    [20, "urgent"],
  ])("%i min es %s", (minutes, level) => {
    expect(waitLevel(minutes)).toBe(level);
  });
});
