"""Entrada del chat · Recibe la pregunta, arranca el runner y la devuelve en streaming (SSE)."""

import json
from collections.abc import AsyncIterator
from dataclasses import replace
from functools import lru_cache, partial
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Request, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from supabase import Client

from app.agent.api.sse import sse
from app.agent.chat import conversations, threads
from app.agent.chat.attachments import MAX_ATTACHMENTS, Attachment, with_attachments
from app.agent.core.events import AgentEvent
from app.agent.core.runner import run_agent
from app.agent.llm.client import LLMClient, LLMUnavailableError, get_llm
from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from app.agent.tools.registry import ToolRegistry
from app.core.deps import Actor, get_actor
from app.core.rate_limit import chat_limit, limiter
from app.db.client import get_db, run_db

router = APIRouter(prefix="/agent", tags=["agent"])

MAX_TEXT = 2000
MAX_AUDIT = 2000
UNAVAILABLE = "El asistente no está disponible ahora. Puedes pedir desde la carta o llamar al mozo."
PUBLIC_TOOL_FIELDS = ("name", "label", "ok")

Db = Annotated[Client, Depends(get_db)]
CurrentActor = Annotated[Actor, Depends(get_actor)]


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=MAX_TEXT)
    conversation_id: str | None = Field(default=None, max_length=64)
    edit_message_id: int | None = Field(default=None, description="Mensaje propio que se reescribe")
    attachments: list[Attachment] = Field(default_factory=list, max_length=MAX_ATTACHMENTS)


class RatingIn(BaseModel):
    rating: Literal[-1, 1] | None


@lru_cache
def get_registry() -> ToolRegistry:
    """Registry único de tools, creado una sola vez."""
    return build_registry()


def tool_context(actor: Actor, db: Client, llm: LLMClient | None = None) -> ToolContext:
    """Arma el ToolContext a partir de quien llama (mesa o personal)."""
    return ToolContext(
        db=db,
        restaurant_id=actor.restaurant_id,
        role=actor.role,
        table_id=actor.table_id,
        session_id=actor.session_id,
        user_id=actor.user_id,
        user_name=actor.name,
        visitor_id=actor.visitor_id,
        llm=llm,
    )


def _save_tool(db: Client, conversation_id: str, data: dict) -> None:
    # Auditoría: qué tool usó el agente, con qué argumentos, si funcionó y qué devolvió
    result = json.dumps(data["result"], ensure_ascii=False, default=str)[:MAX_AUDIT]
    audit = json.dumps(
        {"args": data["args"], "ok": data["ok"], "result": result}, ensure_ascii=False
    )
    conversations.save(db, conversation_id, "tool", audit, tool_name=data["name"])


async def _events(
    ctx: ToolContext, registry: ToolRegistry, body: ChatRequest
) -> AsyncIterator[str]:
    db = ctx.db
    conversation_id = await run_db(lambda: conversations.resolve(db, ctx, body.conversation_id))
    ctx = replace(ctx, conversation_id=conversation_id)
    past = await run_db(lambda: conversations.history(db, conversation_id))
    files = [a.model_dump() for a in body.attachments]
    user_message_id = await run_db(
        lambda: conversations.save(db, conversation_id, "user", body.message, attachments=files)
    )
    yield sse("meta", {"conversation_id": conversation_id, "user_message_id": user_message_id})

    metrics: dict = {}
    message_id = None
    try:
        prompt = with_attachments(body.message, files)
        async for event in run_agent(ctx.llm, registry, ctx, past, prompt):
            if event.type == "usage":
                metrics = event.data
            elif event.type == "final":
                message_id = await run_db(
                    partial(
                        conversations.save,
                        db,
                        conversation_id,
                        "assistant",
                        event.data["text"],
                        **metrics,
                    )
                )
            else:
                if event.type == "tool":
                    await run_db(partial(_save_tool, db, conversation_id, event.data))
                    event = AgentEvent("tool", {k: event.data[k] for k in PUBLIC_TOOL_FIELDS})
                yield sse(event.type, event.data)
    except LLMUnavailableError:
        await run_db(
            partial(
                conversations.save,
                db,
                conversation_id,
                "assistant",
                UNAVAILABLE,
                error="llm_unavailable",
            )
        )
        yield sse("error", {"code": "llm_unavailable", "detail": UNAVAILABLE})
        return
    yield sse("done", {"message_id": message_id})


@router.post("/chat")
@limiter.limit(chat_limit)
async def chat(
    request: Request,
    body: ChatRequest,
    actor: CurrentActor,
    db: Db,
    llm: Annotated[LLMClient, Depends(get_llm)],
    registry: Annotated[ToolRegistry, Depends(get_registry)],
) -> StreamingResponse:
    if body.edit_message_id is not None:
        # Se valida antes de abrir el stream para responder un error HTTP normal
        ctx, cid, mid = tool_context(actor, db), body.conversation_id or "", body.edit_message_id
        kept = await run_db(lambda: threads.supersede_from(db, ctx, cid, mid))
        # Editar el texto conserva los archivos del mensaje original
        if not body.attachments:
            body.attachments = [Attachment(**a) for a in kept]
    headers = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}
    return StreamingResponse(
        _events(tool_context(actor, db, llm), registry, body),
        media_type="text/event-stream",
        headers=headers,
    )


@router.put("/messages/{message_id}/rating", status_code=204)
async def rate_message(message_id: int, body: RatingIn, actor: CurrentActor, db: Db) -> Response:
    ctx = tool_context(actor, db)
    await run_db(lambda: conversations.rate(db, ctx, message_id, body.rating))
    return Response(status_code=204)
