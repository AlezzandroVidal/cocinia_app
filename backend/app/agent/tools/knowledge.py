"""Tools del RAG: buscar en la base de conocimiento y proponer guardar documentos."""

from typing import Any, Literal

from pydantic import BaseModel, Field

from app.agent.rag.retrieval import retrieve
from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.agent.tools.shared import ADMIN, confirm_action
from app.db.client import run_db
from app.modules.insights import unanswered


class SearchKnowledgeArgs(BaseModel):
    query: str = Field(min_length=2, max_length=200)


# customer, waiter, admin · consulta el RAG · sin confirmación
async def search_knowledge(ctx: ToolContext, args: SearchKnowledgeArgs) -> dict[str, Any]:
    chunks = await retrieve(ctx, args.query)
    if not chunks:
        await run_db(
            lambda: unanswered.record(ctx.db, ctx.restaurant_id, ctx.conversation_id, args.query)
        )
        return {"results": [], "note": "Sin información registrada: dilo y ofrece llamar al mozo."}
    return {"results": chunks}


class SaveKnowledgeArgs(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    text: str = Field(min_length=3, max_length=6000, description="Texto tal cual del adjunto")
    source: Literal["faq", "politicas", "documento"] = "documento"


# admin · propone guardar un documento en el RAG · confirma el admin
async def save_to_knowledge(ctx: ToolContext, args: SaveKnowledgeArgs) -> dict[str, Any]:
    # Cambia lo que el agente responde a los clientes: lo confirma el admin con un botón
    return confirm_action(
        f"Agregar «{args.title}» a la base de conocimiento",
        args.text[:280],
        "POST",
        "/knowledge",
        args.model_dump(),
    )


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
    Tool(
        name="save_to_knowledge",
        description=(
            "Propone guardar un texto (por ejemplo, un archivo adjunto) en la base de "
            "conocimiento del agente. El administrador lo confirma con un botón."
        ),
        params=SaveKnowledgeArgs,
        handler=save_to_knowledge,
        roles=ADMIN,
        label="Preparando el documento…",
    ),
]
