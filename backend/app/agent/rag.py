from typing import Any

from app.agent.llm import LLMClient
from app.agent.tools.base import ToolContext
from app.db.client import run_db


async def retrieve(
    ctx: ToolContext, llm: LLMClient, query: str, k: int = 5
) -> list[dict[str, Any]]:
    [vector] = await llm.embed([query])
    params = {"p_restaurant": ctx.restaurant_id, "p_embedding": vector, "p_k": k}
    rows = await run_db(lambda: ctx.db.rpc("match_knowledge", params).execute().data)
    return [
        {"source": r["source"], "content": r["content"], "similarity": round(r["similarity"], 3)}
        for r in rows
    ]
