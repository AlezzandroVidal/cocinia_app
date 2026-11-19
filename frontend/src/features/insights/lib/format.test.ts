import { describe, expect, it } from "vitest";

import { formatMs, healthWarning, satisfaction } from "@/features/insights/lib/format";

describe("insights format", () => {
  it("formats latency", () => {
    expect(formatMs(null)).toBe("—");
    expect(formatMs(850)).toBe("850 ms");
    expect(formatMs(2340)).toBe("2,3 s");
  });

  it("computes satisfaction from thumbs", () => {
    expect(satisfaction(0, 0)).toBe("—");
    expect(satisfaction(3, 1)).toBe("75 %");
  });

  it("warns when no provider works", () => {
    const ok = { configured_providers: ["groq"], last_error_at: null, last_reply_failed: false };
    expect(healthWarning(ok)).toBeNull();
    expect(healthWarning({ ...ok, configured_providers: [] })).toMatch(/claves/);
    expect(healthWarning({ ...ok, last_reply_failed: true })).toMatch(/todos los proveedores/);
  });
});
