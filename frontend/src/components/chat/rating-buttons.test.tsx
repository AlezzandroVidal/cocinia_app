import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { RatingButtons } from "./rating-buttons";

describe("RatingButtons", () => {
  it("marca la valoración y la quita al volver a pulsar", async () => {
    const onRate = vi.fn();
    const { rerender } = render(<RatingButtons onRate={onRate} />);
    await userEvent.click(screen.getByRole("button", { name: "Respuesta útil" }));
    expect(onRate).toHaveBeenLastCalledWith(1);
    rerender(<RatingButtons rating={1} onRate={onRate} />);
    expect(screen.getByRole("button", { name: "Respuesta útil" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await userEvent.click(screen.getByRole("button", { name: "Respuesta útil" }));
    expect(onRate).toHaveBeenLastCalledWith(null);
  });
});
