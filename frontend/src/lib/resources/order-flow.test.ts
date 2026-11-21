import { nextStep, undoTarget } from "./order-flow";

describe("order-flow", () => {
  it("cada rol solo ve el paso que le toca", () => {
    expect(nextStep("pending", "kitchen")?.label).toBe("Empezar");
    expect(nextStep("ready", "kitchen")).toBeNull();
    expect(nextStep("ready", "waiter")?.status).toBe("served");
    expect(nextStep("ready", "admin")?.status).toBe("served");
    expect(nextStep("served", "admin")).toBeNull();
  });

  it("solo se deshace el paso siguiente, no una cancelación", () => {
    expect(undoTarget("ready", "served")).toBe("ready");
    expect(undoTarget("pending", "preparing")).toBe("pending");
    expect(undoTarget("pending", "cancelled")).toBeNull();
  });
});
