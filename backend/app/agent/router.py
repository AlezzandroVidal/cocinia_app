from functools import lru_cache
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field
from supabase import Client

from app.agent.llm import LLMClient, LLMUnavailableError, build_providers
from app.agent.runner import run_agent
from app.agent.tools import build_registry
from app.agent.tools.base import ToolContext, ToolRegistry
from app.core.config import get_settings
from app.core.deps import Actor, get_actor
from app.core.errors import llm_unavailable
from app.core.rate_limit import chat_limit, limiter
from app.db.client import get_db

router = APIRouter(prefix="/agent", tags=["agent"])

MAX_TEXT = 2000


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=MAX_TEXT)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=MAX_TEXT)
    history: list[HistoryMessage] = Field(default_factory=list, max_length=20)


class ChatResponse(BaseModel):
    reply: str
    actions: list[dict[str, Any]]


@lru_cache
def get_llm() -> LLMClient:
    settings = get_settings()
    return LLMClient(build_providers(settings), settings)


@lru_cache
def get_registry() -> ToolRegistry:
    return build_registry()


@router.post("/chat")
@limiter.limit(chat_limit)
async def chat(
    request: Request,
    body: ChatRequest,
    actor: Annotated[Actor, Depends(get_actor)],
    db: Annotated[Client, Depends(get_db)],
    llm: Annotated[LLMClient, Depends(get_llm)],
    registry: Annotated[ToolRegistry, Depends(get_registry)],
) -> ChatResponse:
    ctx = ToolContext(
        db=db,
        restaurant_id=actor.restaurant_id,
        role=actor.role,
        table_id=actor.table_id,
        session_id=actor.session_id,
        user_id=actor.user_id,
    )
    history = [m.model_dump() for m in body.history]
    try:
        result = await run_agent(llm, registry, ctx, history, body.message)
    except LLMUnavailableError as exc:
        raise llm_unavailable() from exc
    return ChatResponse(reply=result.reply, actions=result.actions)
