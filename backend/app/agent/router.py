import json
from collections.abc import AsyncIterator
from functools import lru_cache, partial
from typing import Annotated

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from supabase import Client

from app.agent import conversations
from app.agent.events import AgentEvent
from app.agent.llm import LLMClient, LLMUnavailableError, get_llm
from app.agent.runner import run_agent
from app.agent.sse import sse
from app.agent.tools import build_registry
from app.agent.tools.base import ToolContext, ToolRegistry
from app.core.deps import Actor, get_actor
from app.core.rate_limit import chat_limit, limiter
from app.db.client import get_db, run_db

router = APIRouter(prefix="/agent", tags=["agent"])

MAX_TEXT = 2000
UNAVAILABLE = "El asistente no está disponible ahora. Puedes pedir desde la carta o llamar al mozo."


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=MAX_TEXT)
    conversation_id: str | None = Field(default=None, max_length=64)


@lru_cache
def get_registry() -> ToolRegistry:
    return build_registry()


def _save_tool(db: Client, conversation_id: str, name: str, audit: dict) -> None:
    # Auditoría: qué tool usó el agente, con qué argumentos y si funcionó
    content = json.dumps(audit, ensure_ascii=False)
    conversations.save(db, conversation_id, "tool", content, tool_name=name)


async def _events(
    ctx: ToolContext, registry: ToolRegistry, body: ChatRequest
) -> AsyncIterator[str]:
    db = ctx.db
    conversation_id = await run_db(lambda: conversations.resolve(db, ctx, body.conversation_id))
    past = await run_db(lambda: conversations.history(db, conversation_id))
    await run_db(lambda: conversations.save(db, conversation_id, "user", body.message))
    yield sse("meta", {"conversation_id": conversation_id})

    metrics: dict = {}
    try:
        async for event in run_agent(ctx.llm, registry, ctx, past, body.message):
            if event.type == "usage":
                metrics = event.data
            elif event.type == "final":
                text = event.data["text"]
                await run_db(
                    partial(conversations.save, db, conversation_id, "assistant", text, **metrics)
                )
            else:
                if event.type == "tool":
                    audit = {k: event.data[k] for k in ("args", "ok")}
                    await run_db(
                        partial(_save_tool, db, conversation_id, event.data["name"], audit)
                    )
                    event = AgentEvent("tool", {k: event.data[k] for k in ("name", "label", "ok")})
                yield sse(event.type, event.data)
    except LLMUnavailableError:
        yield sse("error", {"code": "llm_unavailable", "detail": UNAVAILABLE})
        return
    yield sse("done", {})


@router.post("/chat")
@limiter.limit(chat_limit)
async def chat(
    request: Request,
    body: ChatRequest,
    actor: Annotated[Actor, Depends(get_actor)],
    db: Annotated[Client, Depends(get_db)],
    llm: Annotated[LLMClient, Depends(get_llm)],
    registry: Annotated[ToolRegistry, Depends(get_registry)],
) -> StreamingResponse:
    ctx = ToolContext(
        db=db,
        restaurant_id=actor.restaurant_id,
        role=actor.role,
        table_id=actor.table_id,
        session_id=actor.session_id,
        user_id=actor.user_id,
        llm=llm,
    )
    headers = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}
    return StreamingResponse(
        _events(ctx, registry, body), media_type="text/event-stream", headers=headers
    )
