"""Tool del comensal para llamar al mozo o pedir la cuenta."""

from typing import Any, Literal

from pydantic import BaseModel

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.db.client import run_db
from app.modules.calls.service import create_call


class CallWaiterArgs(BaseModel):
    kind: Literal["waiter", "bill"] = "waiter"


# customer · llama al mozo o pide la cuenta · sin confirmación
async def call_waiter(ctx: ToolContext, args: CallWaiterArgs) -> dict[str, Any]:
    session = ctx.table_session()
    await run_db(lambda: create_call(ctx.db, ctx.restaurant_id, session, args.kind))
    return {"ok": True}


TOOLS = [
    Tool(
        name="call_waiter",
        description="Llama al mozo a la mesa o solicita la cuenta cuando el comensal lo pide.",
        params=CallWaiterArgs,
        handler=call_waiter,
        roles=frozenset({"customer"}),
        label="Avisando al mozo…",
    ),
]
