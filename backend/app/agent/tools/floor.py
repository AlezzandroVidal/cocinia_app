from datetime import UTC, datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.agent.tools.base import Tool, ToolContext
from app.agent.tools.common import FRONT, STAFF, confirm_action, table_by_number
from app.core.errors import DomainError
from app.core.pagination import Page
from app.db.client import run_db
from app.modules.calls import service as calls
from app.modules.orders import service as orders
from app.modules.orders.status import can_transition
from app.modules.sessions import service as sessions

ACTIVE = ["pending", "preparing", "ready"]
PAGE = Page(limit=50, offset=0)
WAIT_ALERT_MINUTES = 15


def _minutes(iso: str) -> int:
    return int((datetime.now(UTC) - datetime.fromisoformat(iso)).total_seconds() // 60)


def _compact(order: dict[str, Any]) -> dict[str, Any]:
    return {
        "order_id": order["id"],
        "table": order["table_number"],
        "status": order["status"],
        "minutes": _minutes(str(order["created_at"])),
        "lines": [f"{i['quantity']} × {i['name']}" for i in order["items"]],
    }


class NoArgs(BaseModel):
    pass


async def list_active_orders(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    active = await run_db(lambda: orders.list_orders(ctx.db, ctx.restaurant_id, ACTIVE, PAGE))
    return {"orders": [_compact(o) for o in active]}


class UpdateStatusArgs(BaseModel):
    status: Literal["preparing", "ready", "served", "cancelled"]
    table_number: int | None = Field(default=None, ge=1)
    order_id: UUID | None = None

    @model_validator(mode="after")
    def needs_target(self) -> "UpdateStatusArgs":
        if self.table_number is None and self.order_id is None:
            raise ValueError("Indica table_number u order_id")
        return self


def _pick_order(ctx: ToolContext, args: UpdateStatusArgs) -> dict[str, Any]:
    active = orders.list_orders(ctx.db, ctx.restaurant_id, ACTIVE, PAGE)
    candidates = [
        o
        for o in active
        if (
            str(o["id"]) == str(args.order_id)
            if args.order_id
            else o["table_number"] == args.table_number
        )
        and can_transition(o["status"], args.status, ctx.role)
    ]
    if not candidates:
        raise DomainError("invalid_transition", "No hay un pedido en ese estado para cambiar")
    return candidates[0]


async def update_order_status(ctx: ToolContext, args: UpdateStatusArgs) -> dict[str, Any]:
    order = await run_db(lambda: _pick_order(ctx, args))
    if args.status == "cancelled":
        return confirm_action(
            f"Cancelar pedido de la mesa {order['table_number']}",
            ", ".join(f"{i['quantity']} × {i['name']}" for i in order["items"]),
            "PATCH",
            f"/orders/{order['id']}/status",
            {"status": "cancelled"},
        )
    rid, role = ctx.restaurant_id, ctx.role
    updated = await run_db(
        lambda: orders.change_status(ctx.db, rid, order["id"], args.status, role)
    )
    return {"ok": True, **_compact(updated)}


async def list_open_calls(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    pending = await run_db(lambda: calls.list_open_calls(ctx.db, ctx.restaurant_id, PAGE))
    return {
        "calls": [
            {
                "table": c["table_number"],
                "kind": c["kind"],
                "minutes": _minutes(str(c["created_at"])),
            }
            for c in pending
        ]
    }


class TableArgs(BaseModel):
    table_number: int = Field(ge=1)


async def resolve_call(ctx: ToolContext, args: TableArgs) -> dict[str, Any]:
    def work() -> int:
        pending = calls.list_open_calls(ctx.db, ctx.restaurant_id, PAGE)
        mine = [c for c in pending if c["table_number"] == args.table_number]
        for call in mine:
            calls.resolve_call(ctx.db, ctx.restaurant_id, str(call["id"]))
        return len(mine)

    return {"resolved": await run_db(work)}


async def open_table(ctx: ToolContext, args: TableArgs) -> dict[str, Any]:
    table = await run_db(lambda: table_by_number(ctx.db, ctx.restaurant_id, args.table_number))
    await run_db(lambda: sessions.open_session(ctx.db, ctx.restaurant_id, table["id"], ctx.user_id))
    return {"ok": True, "table": args.table_number}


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
        "list_active_orders",
        "Lista los pedidos activos con mesa, estado y minutos de espera.",
        NoArgs,
        list_active_orders,
        STAFF,
        "Revisando pedidos…",
    ),
    Tool(
        "update_order_status",
        "Cambia el estado de un pedido por número de mesa u order_id.",
        UpdateStatusArgs,
        update_order_status,
        STAFF,
        "Actualizando el pedido…",
    ),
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
