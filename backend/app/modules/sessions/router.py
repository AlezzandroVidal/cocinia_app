from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Request
from supabase import Client

from app.core.config import get_settings
from app.core.deps import FRONT, STAFF, Actor, require_roles
from app.core.rate_limit import limiter, public_limit
from app.core.table_session import TableClaims, issue_table_token
from app.db.client import get_db, run_db
from app.modules.sessions import billing, service, timeline
from app.modules.sessions.schemas import (
    BillOut,
    QrExchangeIn,
    SessionOut,
    SessionTimelineOut,
    TableSessionOut,
)

router = APIRouter(tags=["sessions"])

Db = Annotated[Client, Depends(get_db)]
Staff = Annotated[Actor, Depends(require_roles(*STAFF))]
Front = Annotated[Actor, Depends(require_roles(*FRONT))]
Customer = Annotated[Actor, Depends(require_roles("customer"))]


def _restaurant_name(db: Client, restaurant_id: str) -> str:
    rows = db.table("restaurants").select("name").eq("id", restaurant_id).limit(1).execute().data
    return rows[0]["name"]


@router.post("/public/session")
@limiter.limit(public_limit)
async def exchange_qr(request: Request, body: QrExchangeIn, db: Db) -> TableSessionOut:
    table, session, joined = await run_db(lambda: service.session_for_qr(db, str(body.qr_token)))
    claims = TableClaims(table["restaurant_id"], table["id"], session["id"])
    token, expires_at = issue_table_token(claims, get_settings())
    name = await run_db(lambda: _restaurant_name(db, table["restaurant_id"]))
    return TableSessionOut(
        token=token,
        expires_at=expires_at,
        table_number=table["number"],
        restaurant_name=name,
        table_was_occupied=joined,
    )


@router.get("/sessions")
async def list_open_sessions(actor: Staff, db: Db) -> list[SessionOut]:
    return await run_db(lambda: service.list_open_sessions(db, actor.restaurant_id))


@router.post("/tables/{table_id}/sessions", status_code=201)
async def open_session(table_id: UUID, actor: Front, db: Db) -> SessionOut:
    rid, uid = actor.restaurant_id, actor.user_id
    return await run_db(lambda: service.open_session(db, rid, str(table_id), uid))


@router.post("/sessions/{session_id}/close")
async def close_session(session_id: UUID, actor: Front, db: Db) -> SessionOut:
    return await run_db(lambda: service.close_session(db, actor.restaurant_id, str(session_id)))


@router.get("/sessions/{session_id}/bill")
async def session_bill(session_id: UUID, actor: Staff, db: Db) -> BillOut:
    return await run_db(lambda: billing.build_bill(db, actor.restaurant_id, str(session_id)))


@router.get("/sessions/{session_id}/timeline")
async def session_timeline(session_id: UUID, actor: Staff, db: Db) -> SessionTimelineOut:
    rid = actor.restaurant_id
    return await run_db(lambda: timeline.session_timeline(db, rid, str(session_id)))


@router.get("/public/bill")
@limiter.limit(public_limit)
async def my_bill(request: Request, actor: Customer, db: Db) -> BillOut:
    sid = actor.session_id or ""
    return await run_db(lambda: billing.build_bill(db, actor.restaurant_id, sid))
