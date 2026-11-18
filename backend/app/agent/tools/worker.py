from typing import Any
from uuid import UUID

from pydantic import BaseModel

from app.agent.tools.base import Tool, ToolContext
from app.db.client import run_db


class SetAvailabilityArgs(BaseModel):
    item_id: UUID
    available: bool


async def set_item_availability(ctx: ToolContext, args: SetAvailabilityArgs) -> dict[str, Any]:
    def work():
        return (
            ctx.db.table("menu_items")
            .update({"is_available": args.available})
            .eq("id", str(args.item_id))
            .eq("restaurant_id", ctx.restaurant_id)
            .execute()
            .data
        )

    updated = await run_db(work)
    return {"ok": bool(updated)} if updated else {"error": "not_found"}


TOOLS = [
    Tool(
        name="set_item_availability",
        description="Marca un plato como agotado o disponible por su id.",
        params=SetAvailabilityArgs,
        handler=set_item_availability,
        roles=frozenset({"waiter", "kitchen", "admin"}),
    ),
]
