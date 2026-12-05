"""Tools del personal para pedidos: tomar un pedido de una mesa y ver su trazabilidad."""

from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.floor_orders import compact_order
from app.agent.tools.registry import Tool
from app.agent.tools.shared import FRONT, STAFF, confirm_action, table_by_number
from app.db.client import run_db
from app.modules.orders import service as orders
from app.modules.orders.trace import order_steps
from app.modules.sessions import service as sessions


class StaffLine(BaseModel):
    menu_item_id: UUID
    quantity: int = Field(default=1, ge=1, le=20)
    notes: str | None = Field(default=None, max_length=200, description="Petición para el plato")


class TakeOrderArgs(BaseModel):
    table_number: int = Field(ge=1)
    lines: list[StaffLine] = Field(min_length=1, max_length=15)
    note: str | None = Field(default=None, max_length=300, description="Nota de todo el pedido")


# waiter, admin · abre la mesa si hace falta y arma su pedido · confirma la persona
async def take_order(ctx: ToolContext, args: TakeOrderArgs) -> dict[str, Any]:
    def work() -> dict[str, Any]:
        rid = ctx.restaurant_id
        table = table_by_number(ctx.db, rid, args.table_number)
        session = sessions.find_open_session(ctx.db, rid, table["id"])
        session = session or sessions.open_session(ctx.db, rid, table["id"], ctx.user_id)
        for line in args.lines:
            view = orders.add_item(
                ctx.db, rid, session, str(line.menu_item_id), line.quantity, line.notes
            )
        if args.note and args.note.strip():
            view = orders.set_draft_notes(ctx.db, rid, session, args.note.strip())
        return view

    view = await run_db(work)
    dishes = ", ".join(f"{i['quantity']} × {i['name']}" for i in view["items"])
    proposal = confirm_action(
        f"Enviar a cocina el pedido de la mesa {args.table_number}",
        f"{dishes}. Total S/ {view['total']}.",
        "POST",
        f"/orders/{view['id']}/confirm",
    )
    return {**proposal, "order": compact_order(view)}


class TraceArgs(BaseModel):
    table_number: int = Field(ge=1, description="Mesa con la visita abierta")


# waiter, kitchen, admin · cada pedido de la visita con la hora de cada estado · sin confirmación
async def order_trace(ctx: ToolContext, args: TraceArgs) -> dict[str, Any]:
    def work() -> dict[str, Any]:
        rid = ctx.restaurant_id
        table = table_by_number(ctx.db, rid, args.table_number)
        session = sessions.require_open_session(ctx.db, rid, table["id"])
        sent = orders.list_session_orders(ctx.db, session["id"])
        steps = order_steps(ctx.db, rid, [o["id"] for o in sent])
        return {
            "table": args.table_number,
            "orders": [{**compact_order(o), "steps": steps.get(o["id"], [])} for o in sent],
        }

    return await run_db(work)


TOOLS = [
    Tool(
        name="take_order",
        description=(
            "El personal toma el pedido de una mesa: la abre si está libre, añade los platos "
            "(ids de search_menu) y prepara el envío a cocina, que la persona confirma."
        ),
        params=TakeOrderArgs,
        handler=take_order,
        roles=FRONT,
        label="Tomando el pedido…",
    ),
    Tool(
        name="order_trace",
        description=(
            "Trazabilidad de los pedidos de una mesa abierta: estado, platos, notas y a qué "
            "hora se pidió, empezó a prepararse, estuvo listo y se sirvió."
        ),
        params=TraceArgs,
        handler=order_trace,
        roles=STAFF,
        label="Revisando la trazabilidad…",
    ),
]
