"""Tools del salón: llamados, abrir y cerrar mesas, y resumen del servicio."""

from typing import Any

from pydantic import BaseModel, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.floor_orders import PAGE, NoArgs, list_active_orders, minutes_since
from app.agent.tools.registry import Tool
from app.agent.tools.shared import FRONT, confirm_action, table_by_number
from app.db.client import run_db
from app.modules.calls import service as calls
from app.modules.sessions import service as sessions

WAIT_ALERT_MINUTES = 15


# waiter, admin · lista llamados pendientes · sin confirmación
async def list_open_calls(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    pending = await run_db(lambda: calls.list_open_calls(ctx.db, ctx.restaurant_id, PAGE))
    return {
        "calls": [
            {
                "table": c["table_number"],
                "kind": c["kind"],
                "minutes": minutes_since(str(c["created_at"])),
            }
            for c in pending
        ]
    }


class TableArgs(BaseModel):
    table_number: int = Field(ge=1)


# waiter, admin · marca llamados como atendidos · sin confirmación
async def resolve_call(ctx: ToolContext, args: TableArgs) -> dict[str, Any]:
    def work() -> int:
        pending = calls.list_open_calls(ctx.db, ctx.restaurant_id, PAGE)
        mine = [c for c in pending if c["table_number"] == args.table_number]
        for call in mine:
            calls.resolve_call(ctx.db, ctx.restaurant_id, str(call["id"]))
        return len(mine)

    return {"resolved": await run_db(work)}


# waiter, admin · abre una mesa libre · sin confirmación
async def open_table(ctx: ToolContext, args: TableArgs) -> dict[str, Any]:
    table = await run_db(lambda: table_by_number(ctx.db, ctx.restaurant_id, args.table_number))
    await run_db(lambda: sessions.open_session(ctx.db, ctx.restaurant_id, table["id"], ctx.user_id))
    return {"ok": True, "table": args.table_number}


# waiter, admin · prepara cobro y cierre · confirma la persona
async def close_table(ctx: ToolContext, args: TableArgs) -> dict[str, Any]:
    def find() -> dict[str, Any]:
        table = table_by_number(ctx.db, ctx.restaurant_id, args.table_number)
        return sessions.require_open_session(ctx.db, ctx.restaurant_id, table["id"])

    session = await run_db(find)
    return confirm_action(
        f"Cobrar y cerrar la mesa {args.table_number}",
        "Se cierra la cuenta; los siguientes comensales empiezan de cero.",
        "POST",
        f"/sessions/{session['id']}/close",
    )


# waiter, admin · resume el servicio · sin confirmación
async def service_summary(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    active = (await list_active_orders(ctx, NoArgs()))["orders"]
    pending_calls = (await list_open_calls(ctx, NoArgs()))["calls"]
    waiting = [o for o in active if o["status"] != "ready" and o["minutes"] >= WAIT_ALERT_MINUTES]
    return {
        "waiting_too_long": [{"table": o["table"], "minutes": o["minutes"]} for o in waiting],
        "ready_to_serve": [o["table"] for o in active if o["status"] == "ready"],
        "calls": pending_calls,
    }


TOOLS = [
    Tool(
        "list_open_calls",
        "Lista los llamados de mozo y pedidos de cuenta pendientes.",
        NoArgs,
        list_open_calls,
        FRONT,
        "Revisando llamados…",
    ),
    Tool(
        "resolve_call",
        "Marca como atendidos los llamados de una mesa.",
        TableArgs,
        resolve_call,
        FRONT,
        "Atendiendo el llamado…",
    ),
    Tool(
        "open_table",
        "Abre una mesa libre para nuevos comensales.",
        TableArgs,
        open_table,
        FRONT,
        "Abriendo la mesa…",
    ),
    Tool(
        "close_table",
        "Prepara el cobro y cierre de una mesa; la persona lo confirma.",
        TableArgs,
        close_table,
        FRONT,
        "Preparando el cierre…",
    ),
    Tool(
        "service_summary",
        "Resume el servicio: mesas que esperan mucho, pedidos listos y llamados.",
        NoArgs,
        service_summary,
        FRONT,
        "Resumiendo el servicio…",
    ),
]
