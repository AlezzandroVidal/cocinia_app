"""Tool del personal para agotar o reactivar un plato."""

from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.db.client import run_db
from app.modules.menu.service import set_availability


class SetAvailabilityArgs(BaseModel):
    item_id: UUID = Field(
        description="id obtenido con search_menu (include_unavailable si está agotado)"
    )
    available: bool


# waiter, kitchen, admin · agota o reactiva un plato · sin confirmación
async def set_item_availability(ctx: ToolContext, args: SetAvailabilityArgs) -> dict[str, Any]:
    item = await run_db(
        lambda: set_availability(ctx.db, ctx.restaurant_id, str(args.item_id), args.available)
    )
    return {"ok": True, "name": item["name"], "available": item["is_available"]}


TOOLS = [
    Tool(
        name="set_item_availability",
        description="Marca un plato como agotado o disponible por su id.",
        params=SetAvailabilityArgs,
        handler=set_item_availability,
        roles=frozenset({"waiter", "kitchen", "admin"}),
    ),
]
