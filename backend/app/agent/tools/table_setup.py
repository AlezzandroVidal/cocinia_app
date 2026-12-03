"""Tool del admin para crear mesas."""

from typing import Any

from pydantic import BaseModel, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.db.client import run_db
from app.modules.tables.service import create_tables as create_tables_service


class CreateTablesArgs(BaseModel):
    count: int = Field(ge=1, le=50)
    seats: int = Field(default=4, ge=1, le=20)


# admin · crea mesas nuevas · sin confirmación
async def create_tables(ctx: ToolContext, args: CreateTablesArgs) -> dict[str, Any]:
    rows = await run_db(
        lambda: create_tables_service(ctx.db, ctx.restaurant_id, args.count, args.seats)
    )
    return {"created": [r["number"] for r in rows]}


TOOLS = [
    Tool(
        name="create_tables",
        description="Crea mesas nuevas con su código QR, numeradas tras las existentes.",
        params=CreateTablesArgs,
        handler=create_tables,
        roles=frozenset({"admin"}),
    ),
]
