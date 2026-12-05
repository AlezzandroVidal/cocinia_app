"""Tool de historial: el personal consulta cualquier pedido enviado, no solo los activos."""

from datetime import date
from typing import Any

from pydantic import BaseModel, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.floor_orders import compact_order
from app.agent.tools.registry import Tool
from app.agent.tools.shared import STAFF, table_by_number
from app.core.pagination import Page
from app.core.periods import Period
from app.db.client import run_db
from app.modules.orders import history

PAGE = Page(limit=50, offset=0)


class HistoryArgs(BaseModel):
    day: date | None = Field(default=None, description="Día local YYYY-MM-DD; por defecto hoy")
    table_number: int | None = Field(default=None, ge=1)


def _history(ctx: ToolContext, args: HistoryArgs) -> dict[str, Any]:
    """Pedidos del día pedido (hoy por defecto), opcionalmente de una sola mesa."""
    rid = ctx.restaurant_id
    period = Period(args.day, args.day) if args.day else history.today(ctx.db, rid)
    table = table_by_number(ctx.db, rid, args.table_number)["id"] if args.table_number else None
    result = history.order_history(ctx.db, rid, period, [], PAGE, table)
    return {"orders": [compact_order(o) for o in result["items"]], "total": result["total"]}


# waiter, kitchen, admin · pedidos de un día (y mesa), servidos o no · sin confirmación
async def order_history(ctx: ToolContext, args: HistoryArgs) -> dict[str, Any]:
    return await run_db(lambda: _history(ctx, args))


TOOLS = [
    Tool(
        "order_history",
        "Pedidos enviados de un día, con platos, notas, estado y total; filtra por mesa.",
        HistoryArgs,
        order_history,
        STAFF,
        "Buscando pedidos…",
    ),
]
