import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { api } from "@/lib/api";
import type { WaiterCall } from "@/lib/resources/calls";
import type { TableSession } from "@/lib/resources/sessions";
import { renderAt } from "@/lib/test-utils";

import { TableActivity } from "./table-activity";

vi.mock("@/lib/api", () => ({ api: vi.fn() }));

const session = { id: "s1", table_id: "t1", opened_at: "2026-11-21T17:00:00Z", closed_at: null };
const scan = {
  id: "c1",
  table_id: "t1",
  table_number: 4,
  session_id: "s1",
  kind: "scan",
  created_at: "2026-11-21T17:20:00Z",
  resolved_at: null,
} as WaiterCall;

describe("TableActivity", () => {
  it("avisa del escaneo en mesa ocupada y permite marcarlo atendido", async () => {
    renderAt("/", { "/": <TableActivity session={session as TableSession} calls={[scan]} /> });
    expect(screen.getByRole("alert")).toHaveTextContent("QR escaneado en mesa ocupada");
    expect(screen.getByText(/Abierta a las 12:00/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Atendido" }));
    expect(api).toHaveBeenCalledWith("/calls/c1/resolve", { method: "PATCH" });
  });
});
