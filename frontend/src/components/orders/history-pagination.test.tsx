import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { HistoryPagination } from "./history-pagination";

describe("HistoryPagination", () => {
  it("muestra el rango y salta a la última página", async () => {
    const onChange = vi.fn();
    render(<HistoryPagination page={0} pageSize={25} total={60} onChange={onChange} />);
    expect(screen.getByText("1–25 de 60 pedidos")).toBeInTheDocument();
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Última página" }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});
