"""Tools de cocina y salón sobre pedidos activos: ver la cola y cambiar estados."""

from datetime import UTC, datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.agent.tools.shared import STAFF, confirm_action
from app.core.errors import DomainError
from app.core.pagination import Page
from app.db.client import run_db
from app.modules.orders import service as orders
from app.modules.orders.status import can_transition

ACTIVE = ["pending", "preparing", "ready"]
PAGE = Page(limit=50, offset=0)


def minutes_since(iso: str) -> int:
    """Minutos transcurridos desde una fecha ISO."""
    return int((datetime.now(UTC) - datetime.fromisoformat(iso)).total_seconds() // 60)


def _line(item: dict[str, Any]) -> str:
    """Una línea del pedido como texto: «2 × Lomo saltado (sin cebolla)»."""
    text = f"{item['quantity']} × {item['name']}"
    return f"{text} ({item['notes']})" if item["notes"] else text


def compact_order(order: dict[str, Any]) -> dict[str, Any]:
    """Pedido en pocas palabras para el LLM: mesa, estado, minutos, platos y notas."""
    return {
        "order_id": order["id"],
        "table": order["table_number"],
        "status": order["status"],
        "minutes": minutes_since(str(order["created_at"])),
        "lines": [_line(i) for i in order["items"]],
        "note": order["notes"],
        "total": str(order["total"]),
    }


class NoArgs(BaseModel):
    pass


# waiter, kitchen, admin · lista pedidos activos · sin confirmación
async def list_active_orders(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    active = await run_db(lambda: orders.list_orders(ctx.db, ctx.restaurant_id, ACTIVE, PAGE))
    return {"orders": [compact_order(o) for o in active]}


class UpdateStatusArgs(BaseModel):
    status: Literal["preparing", "ready", "served", "cancelled"]
    table_number: int | None = Field(default=None, ge=1)
    order_id: UUID | None = None

    @model_validator(mode="after")
    def needs_target(self) -> "UpdateStatusArgs":
        """Exige saber a qué pedido se refiere: por mesa o por id."""
        if self.table_number is None and self.order_id is None:
            raise ValueError("Indica table_number u order_id")
        return self


def _pick_order(ctx: ToolContext, args: UpdateStatusArgs) -> dict[str, Any]:
    """Primer pedido activo de esa mesa (o id) que este rol puede pasar al nuevo estado."""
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


# waiter, kitchen, admin · cambia el estado · confirmación solo al cancelar
async def update_order_status(ctx: ToolContext, args: UpdateStatusArgs) -> dict[str, Any]:
    order = await run_db(lambda: _pick_order(ctx, args))
    # Cancelar no se deshace: lo confirma la persona con un botón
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
    return {"ok": True, **compact_order(updated)}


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
]
