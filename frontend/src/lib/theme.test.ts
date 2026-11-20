import { act, renderHook } from "@testing-library/react";

import { setTheme, useTheme } from "@/lib/theme";

describe("tema", () => {
  afterEach(() => setTheme("light"));

  it("cambia la clase del documento, lo recuerda y avisa a los componentes", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current).toBe("light");
    act(() => setTheme("dark"));
    expect(result.current).toBe("dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("cocinia:theme")).toBe("dark");
  });
});
