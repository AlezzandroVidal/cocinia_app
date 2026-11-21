import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { api } from "@/lib/api";
import { PAST_PRESETS } from "@/lib/periods";
import { makeOrder } from "@/lib/test-data";
import { renderAt } from "@/lib/test-utils";

import { OrderHistory } from "./order-history";

vi.mock("@/lib/api", () => ({ api: vi.fn() }));

const order = makeOrder({ status: "served", source: "agent" });
const visit = {
  id: "s1",
  table_id: "t4",
  table_number: 4,
  opened_at: "2026-11-18T19:50:00Z",
  closed_at: null,
  opened_by_staff: false,
  orders: [order],
  calls: [],
};

vi.mocked(api).mockImplementation(async (path: string) => {
  if (path.startsWith("/orders/history")) return { items: [order], total: 1 };
  if (path.endsWith("/timeline")) return visit;
  return [];
});

describe("OrderHistory", () => {
  it("abre el detalle del pedido con la visita de la mesa en un panel lateral", async () => {
    renderAt("/", { "/": <OrderHistory period={PAST_PRESETS[0].period()} /> });
    expect(await screen.findByText("1–1 de 1 pedidos")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("row", { name: /Ver pedido de la mesa 4/ }));

    const panel = await screen.findByRole("dialog");
    expect(within(panel).getByText("Pedido · Mesa 4")).toBeInTheDocument();
    expect(within(panel).getByText("Asistente")).toBeInTheDocument();
    expect(within(panel).getByText("2 × Lomo saltado")).toBeInTheDocument();
    expect(await within(panel).findByText("Mesa abierta")).toBeInTheDocument();
    expect(within(panel).getByText("Al escanear el QR")).toBeInTheDocument();
  });
});
