import { parseHours, serializeHours } from "./opening-hours";

describe("opening hours", () => {
  it("lista vacía o día ausente es cerrado", () => {
    const hours = parseHours({ mon: [], tue: [["12:00", "23:00"]] });
    expect(hours.mon.closed).toBe(true);
    expect(hours.sun.closed).toBe(true);
    expect(hours.tue).toEqual({ closed: false, open: "12:00", close: "23:00" });
  });

  it("ida y vuelta conserva el formato de la BD", () => {
    const raw = {
      mon: [],
      tue: [["12:00", "23:00"]],
      wed: [],
      thu: [],
      fri: [["18:00", "02:00"]],
      sat: [],
      sun: [],
    };
    expect(serializeHours(parseHours(raw))).toEqual(raw);
  });
});
