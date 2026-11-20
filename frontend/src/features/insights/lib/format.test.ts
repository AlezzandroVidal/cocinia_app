import { describe, expect, it } from "vitest";

import { healthWarning } from "@/features/insights/lib/format";

describe("insights format", () => {
  it("warns when no provider works", () => {
    const ok = { configured_providers: ["groq"], last_error_at: null, last_reply_failed: false };
    expect(healthWarning(ok)).toBeNull();
    expect(healthWarning({ ...ok, configured_providers: [] })).toMatch(/claves/);
    expect(healthWarning({ ...ok, last_reply_failed: true })).toMatch(/todos los proveedores/);
  });
});
