from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from supabase import Client

from app.core.deps import FRONT, STAFF, Actor, require_roles
from app.core.pagination import Page, page_params
from app.db.client import get_db, run_db
from app.modules.calls import service
from app.modules.calls.schemas import CallIn, CallOut

router = APIRouter(prefix="/calls", tags=["calls"])

Db = Annotated[Client, Depends(get_db)]
Staff = Annotated[Actor, Depends(require_roles(*STAFF))]
Front = Annotated[Actor, Depends(require_roles(*FRONT))]
Customer = Annotated[Actor, Depends(require_roles("customer"))]


@router.post("", status_code=201)
async def create_call(body: CallIn, actor: Customer, db: Db) -> CallOut:
    session = {"id": actor.session_id, "table_id": actor.table_id}
    return await run_db(lambda: service.create_call(db, actor.restaurant_id, session, body.kind))


@router.get("")
async def list_open_calls(
    actor: Staff, db: Db, page: Annotated[Page, Depends(page_params)]
) -> list[CallOut]:
    return await run_db(lambda: service.list_open_calls(db, actor.restaurant_id, page))


@router.patch("/{call_id}/resolve")
async def resolve_call(call_id: UUID, actor: Front, db: Db) -> CallOut:
    return await run_db(lambda: service.resolve_call(db, actor.restaurant_id, str(call_id)))
