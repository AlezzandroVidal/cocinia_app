from typing import Any, Literal

from pydantic import BaseModel

from app.agent.tools.base import Tool, ToolContext
from app.db.client import run_db
from app.modules.calls.service import create_call


class CallWaiterArgs(BaseModel):
    kind: Literal["waiter", "bill"] = "waiter"


async def call_waiter(ctx: ToolContext, args: CallWaiterArgs) -> dict[str, Any]:
    if ctx.table_id is None or ctx.session_id is None:
        return {"error": "no_table"}
    session = {"id": ctx.session_id, "table_id": ctx.table_id}
    await run_db(lambda: create_call(ctx.db, ctx.restaurant_id, session, args.kind))
    return {"ok": True}


TOOLS = [
    Tool(
        name="call_waiter",
        description="Llama al mozo a la mesa o solicita la cuenta cuando el comensal lo pide.",
        params=CallWaiterArgs,
        handler=call_waiter,
        roles=frozenset({"customer"}),
    ),
]
