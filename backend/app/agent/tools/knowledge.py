from typing import Any

from pydantic import BaseModel, Field

from app.agent.rag import retrieve
from app.agent.tools.base import Tool, ToolContext
from app.db.client import run_db
from app.modules.insights import unanswered


class SearchKnowledgeArgs(BaseModel):
    query: str = Field(min_length=2, max_length=200)


async def search_knowledge(ctx: ToolContext, args: SearchKnowledgeArgs) -> dict[str, Any]:
    chunks = await retrieve(ctx, args.query)
    if not chunks:
        await run_db(
            lambda: unanswered.record(ctx.db, ctx.restaurant_id, ctx.conversation_id, args.query)
        )
        return {"results": [], "note": "Sin información registrada: dilo y ofrece llamar al mozo."}
    return {"results": chunks}


TOOLS = [
    Tool(
        name="search_knowledge",
        description=(
            "Busca en las políticas, horarios, FAQs y descripciones del restaurante. "
            "Úsala para preguntas que no son de la carta (pagos, reservas, mascotas, horario)."
        ),
        params=SearchKnowledgeArgs,
        handler=search_knowledge,
        roles=frozenset({"customer", "waiter", "admin"}),
        label="Consultando información del local…",
    ),
]
