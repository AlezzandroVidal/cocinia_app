from typing import Any

from pydantic import BaseModel, Field

from app.agent.tools.base import Tool, ToolContext
from app.db.client import run_db


class CreateTablesArgs(BaseModel):
    count: int = Field(ge=1, le=50)
    seats: int = Field(default=4, ge=1, le=20)


async def create_tables(ctx: ToolContext, args: CreateTablesArgs) -> dict[str, Any]:
    def work() -> list[int]:
        last = (
            ctx.db.table("dining_tables")
            .select("number")
            .eq("restaurant_id", ctx.restaurant_id)
            .order("number", desc=True)
            .limit(1)
            .execute()
            .data
        )
        start = (last[0]["number"] if last else 0) + 1
        rows = [
            {"restaurant_id": ctx.restaurant_id, "number": start + i, "seats": args.seats}
            for i in range(args.count)
        ]
        return [r["number"] for r in ctx.db.table("dining_tables").insert(rows).execute().data]

    return {"created": await run_db(work)}


TOOLS = [
    Tool(
        name="create_tables",
        description="Crea mesas nuevas con su código QR, numeradas tras las existentes.",
        params=CreateTablesArgs,
        handler=create_tables,
        roles=frozenset({"admin"}),
    ),
]
