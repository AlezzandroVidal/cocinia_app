"""Endpoints de los hilos del chat: listar, renombrar, ocultar y adjuntar."""

from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, File, Request, Response, UploadFile
from pydantic import BaseModel, Field
from supabase import Client

from app.agent.api.chat_router import CurrentActor, tool_context
from app.agent.chat import threads
from app.agent.chat.attachments import Attachment, read_attachment
from app.agent.llm.client import LLMClient, LLMUnavailableError, get_llm
from app.core.errors import forbidden, llm_unavailable
from app.core.rate_limit import chat_limit, limiter
from app.db.client import get_db, run_db

router = APIRouter(prefix="/agent", tags=["agent"])

Db = Annotated[Client, Depends(get_db)]


class ThreadOut(BaseModel):
    id: UUID
    title: str
    updated_at: str


class AttachmentRef(BaseModel):
    name: str
    kind: Literal["image", "document"]


class ThreadMessageOut(BaseModel):
    id: int
    role: Literal["user", "assistant"]
    content: str
    attachments: list[AttachmentRef]
    rating: Literal[-1, 1] | None


class RenameIn(BaseModel):
    title: str = Field(min_length=1, max_length=80)


@router.get("/conversations")
async def list_threads(actor: CurrentActor, db: Db) -> list[ThreadOut]:
    return await run_db(lambda: threads.list_threads(db, tool_context(actor, db)))


@router.get("/conversations/{conversation_id}/messages")
async def thread_messages(
    conversation_id: UUID, actor: CurrentActor, db: Db
) -> list[ThreadMessageOut]:
    cid = str(conversation_id)
    return await run_db(lambda: threads.thread_messages(db, tool_context(actor, db), cid))


@router.patch("/conversations/{conversation_id}", status_code=204)
async def rename(conversation_id: UUID, body: RenameIn, actor: CurrentActor, db: Db) -> Response:
    ctx, cid = tool_context(actor, db), str(conversation_id)
    await run_db(lambda: threads.rename(db, ctx, cid, body.title.strip()))
    return Response(status_code=204)


@router.delete("/conversations/{conversation_id}", status_code=204)
async def hide(conversation_id: UUID, actor: CurrentActor, db: Db) -> Response:
    ctx, cid = tool_context(actor, db), str(conversation_id)
    await run_db(lambda: threads.hide(db, ctx, cid))
    return Response(status_code=204)


@router.post("/attachments")
@limiter.limit(chat_limit)
async def upload_attachment(
    request: Request,
    actor: CurrentActor,
    llm: Annotated[LLMClient, Depends(get_llm)],
    file: Annotated[UploadFile, File()],
) -> Attachment:
    # Leer archivos gasta visión del LLM: el visitante anónimo de la landing no adjunta
    if actor.role == "visitor":
        raise forbidden()
    try:
        return await read_attachment(llm, file)
    except LLMUnavailableError as exc:
        raise llm_unavailable() from exc
