from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from supabase import Client

from app.agent.llm.client import LLMClient, get_llm
from app.agent.rag.step2_embed_chunks import embed_if_possible
from app.core.config import get_settings
from app.core.deps import Actor, require_roles
from app.db.client import get_db, run_db
from app.modules.insights import history, model, service, unanswered
from app.modules.insights.model_schemas import ModelOverview
from app.modules.insights.schemas import (
    Actor as ActorRole,
)
from app.modules.insights.schemas import (
    AnswerIn,
    ConversationDetail,
    ConversationSummary,
    InsightsSummary,
    UnansweredOut,
)
from app.modules.knowledge.schemas import AddedOut

router = APIRouter(prefix="/insights", tags=["insights"])

Db = Annotated[Client, Depends(get_db)]
Admin = Annotated[Actor, Depends(require_roles("admin"))]
Days = Annotated[int, Query(ge=1, le=90)]


@router.get("/summary")
async def summary(actor: Admin, db: Db, days: Days = 7) -> InsightsSummary:
    return await run_db(lambda: service.summary(db, actor.restaurant_id, days))


@router.get("/model")
async def model_overview(actor: Admin) -> ModelOverview:
    return model.overview(get_settings())


@router.get("/conversations")
async def conversations(
    actor: Admin,
    db: Db,
    days: Days = 7,
    role: ActorRole | None = None,
    table: Annotated[int | None, Query(ge=1)] = None,
) -> list[ConversationSummary]:
    return await run_db(
        lambda: history.list_conversations(db, actor.restaurant_id, days, role, table)
    )


@router.get("/conversations/{conversation_id}")
async def conversation(conversation_id: UUID, actor: Admin, db: Db) -> ConversationDetail:
    return await run_db(
        lambda: history.conversation_detail(db, actor.restaurant_id, str(conversation_id))
    )


@router.get("/unanswered")
async def unanswered_questions(
    actor: Admin, db: Db, status: Literal["open", "answered", "dismissed"] = "open"
) -> list[UnansweredOut]:
    return await run_db(lambda: unanswered.list_questions(db, actor.restaurant_id, status))


@router.post("/unanswered/{question_id}/answer", status_code=201)
async def answer_question(
    question_id: UUID,
    body: AnswerIn,
    actor: Admin,
    db: Db,
    llm: Annotated[LLMClient, Depends(get_llm)],
) -> AddedOut:
    rid = actor.restaurant_id
    # RAG: la respuesta del admin se guarda como FAQ (paso 1) y se vectoriza (paso 2)
    count = await run_db(lambda: unanswered.answer(db, rid, str(question_id), body.answer))
    return AddedOut(chunks=count, embedded=await embed_if_possible(db, llm, rid))


@router.post("/unanswered/{question_id}/dismiss", status_code=204)
async def dismiss_question(question_id: UUID, actor: Admin, db: Db) -> Response:
    await run_db(lambda: unanswered.dismiss(db, actor.restaurant_id, str(question_id)))
    return Response(status_code=204)
