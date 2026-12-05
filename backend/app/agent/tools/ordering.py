"""Tools del pedido en la mesa: agregar, quitar, anotar, ver, confirmar y pedir la cuenta.

Datos en vivo, sin RAG: el pedido cambia a cada momento y se lee directo de la base."""

from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.db.client import run_db
from app.modules.orders import service as orders
from app.modules.orders.trace import order_steps
from app.modules.sessions.billing import build_bill

CUSTOMER = frozenset({"customer"})


def _summary(order: dict[str, Any] | None) -> dict[str, Any]:
    """Pedido resumido: líneas y total."""
    if not order:
        return {"lines": [], "total": "0.00"}
    lines = [
        {"line_id": i["id"], "name": i["name"], "quantity": i["quantity"], "notes": i["notes"]}
        for i in order["items"]
    ]
    return {
        "order_id": order["id"],
        "lines": lines,
        "note": order.get("notes"),
        "total": str(order["total"]),
    }


def _cart_event(change: str, name: str, quantity: int) -> dict[str, Any]:
    """Avisa a la pantalla del comensal qué cambió en su pedido."""
    return {"type": "cart", "data": {"change": change, "name": name, "quantity": quantity}}


class AddItemArgs(BaseModel):
    menu_item_id: UUID = Field(description="id obtenido con search_menu")
    quantity: int = Field(default=1, ge=1, le=20)
    notes: str | None = Field(default=None, max_length=200)


# customer · agrega un plato al pedido · sin confirmación
async def add_order_item(ctx: ToolContext, args: AddItemArgs) -> dict[str, Any]:
    session = ctx.table_session()
    order = await run_db(
        lambda: orders.add_item(
            ctx.db, ctx.restaurant_id, session, str(args.menu_item_id), args.quantity, args.notes
        )
    )
    added = str(args.menu_item_id)
    name = next((i["name"] for i in order["items"] if str(i["menu_item_id"]) == added), "Plato")
    return {"ok": True, **_summary(order), "ui": _cart_event("added", name, args.quantity)}


class RemoveItemArgs(BaseModel):
    line_id: UUID = Field(description="line_id obtenido con get_order")


# customer · quita un plato del pedido · sin confirmación
async def remove_order_item(ctx: ToolContext, args: RemoveItemArgs) -> dict[str, Any]:
    session = ctx.table_session()
    before = await run_db(lambda: orders.get_draft(ctx.db, session))
    line_id = str(args.line_id)
    line = next((i for i in (before or {}).get("items", []) if str(i["id"]) == line_id), None)
    order = await run_db(lambda: orders.remove_item(ctx.db, session, line_id))
    name, quantity = (line["name"], line["quantity"]) if line else ("Plato", 1)
    return {"ok": True, **_summary(order), "ui": _cart_event("removed", name, quantity)}


class OrderNoteArgs(BaseModel):
    note: str | None = Field(
        description="Petición para todo el pedido; vacía la borra", max_length=300
    )


# customer · anota una petición para todo el pedido · sin confirmación
async def set_order_note(ctx: ToolContext, args: OrderNoteArgs) -> dict[str, Any]:
    note = (args.note or "").strip() or None
    session = ctx.table_session()
    order = await run_db(lambda: orders.set_draft_notes(ctx.db, ctx.restaurant_id, session, note))
    return {"ok": True, **_summary(order)}


class NoArgs(BaseModel):
    pass


# customer · muestra el pedido, lo ya enviado y cómo va cada uno · sin confirmación
async def get_order(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    session = ctx.table_session()
    draft = await run_db(lambda: orders.get_draft(ctx.db, session))
    sent = await run_db(lambda: orders.list_session_orders(ctx.db, session["id"]))
    ids = [o["id"] for o in sent]
    steps = await run_db(lambda: order_steps(ctx.db, ctx.restaurant_id, ids))
    return {
        "draft": _summary(draft),
        "sent": [
            {"status": o["status"], **_summary(o), "steps": steps.get(o["id"], [])} for o in sent
        ],
    }


# customer · prepara el envío a cocina · confirma el comensal
async def confirm_order(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    # El modelo nunca envía a cocina: solo pide al comensal que confirme con el botón
    draft = await run_db(lambda: orders.get_draft(ctx.db, ctx.table_session()))
    summary = _summary(draft)
    if not summary["lines"]:
        return {"error": "empty_order"}
    return {
        "needs_confirmation": True,
        **summary,
        "instruction": "Resume el pedido y pide que pulse «Confirmar pedido».",
        "ui": {"type": "confirm", "data": summary},
    }


# customer · muestra la cuenta de la mesa · sin confirmación
async def get_bill(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    session = ctx.table_session()
    bill = await run_db(lambda: build_bill(ctx.db, ctx.restaurant_id, session["id"]))
    lines = [{"name": line["name"], "quantity": line["quantity"]} for line in bill["lines"]]
    return {"lines": lines, "total": str(bill["total"]), "igv": str(bill["tax"])}


TOOLS = [
    Tool(
        "add_order_item",
        "Añade un plato al pedido en curso de la mesa.",
        AddItemArgs,
        add_order_item,
        CUSTOMER,
        "Añadiendo al pedido…",
    ),
    Tool(
        "remove_order_item",
        "Quita una línea del pedido en curso.",
        RemoveItemArgs,
        remove_order_item,
        CUSTOMER,
        "Actualizando el pedido…",
    ),
    Tool(
        "set_order_note",
        "Anota una petición para todo el pedido (p. ej. «todo junto», «es un cumpleaños»). "
        "Para un solo plato usa notes en add_order_item.",
        OrderNoteArgs,
        set_order_note,
        CUSTOMER,
        "Anotando tu pedido…",
    ),
    Tool(
        "get_order",
        "Muestra el pedido en curso y cómo va cada pedido enviado (estado y hora de cada paso).",
        NoArgs,
        get_order,
        CUSTOMER,
        "Revisando el pedido…",
    ),
    Tool(
        "confirm_order",
        "Prepara el envío a cocina; el comensal debe confirmarlo con un botón.",
        NoArgs,
        confirm_order,
        CUSTOMER,
        "Preparando la confirmación…",
    ),
    Tool(
        "get_bill",
        "Consulta la cuenta de la mesa con IGV.",
        NoArgs,
        get_bill,
        CUSTOMER,
        "Consultando la cuenta…",
    ),
]
