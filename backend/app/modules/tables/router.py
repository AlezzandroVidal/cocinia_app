from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from supabase import Client

from app.core.deps import STAFF, Actor, require_roles
from app.db.client import get_db, run_db
from app.modules.tables import service
from app.modules.tables.schemas import LayoutIn, TableOut, TablesCreate, TableUpdate

router = APIRouter(prefix="/tables", tags=["tables"])

Db = Annotated[Client, Depends(get_db)]
Staff = Annotated[Actor, Depends(require_roles(*STAFF))]
Admin = Annotated[Actor, Depends(require_roles("admin"))]


@router.get("")
async def list_tables(actor: Staff, db: Db) -> list[TableOut]:
    return await run_db(lambda: service.list_tables(db, actor.restaurant_id))


@router.post("", status_code=201)
async def create_tables(body: TablesCreate, actor: Admin, db: Db) -> list[TableOut]:
    return await run_db(
        lambda: service.create_tables(db, actor.restaurant_id, body.count, body.seats)
    )


@router.put("/layout")
async def save_layout(body: LayoutIn, actor: Admin, db: Db) -> list[TableOut]:
    layout = [t.model_dump(mode="json") for t in body.tables]
    return await run_db(lambda: service.save_layout(db, actor.restaurant_id, layout))


@router.patch("/{table_id}")
async def update_table(table_id: UUID, body: TableUpdate, actor: Admin, db: Db) -> TableOut:
    changes = body.model_dump(exclude_none=True)
    return await run_db(
        lambda: service.update_table(db, actor.restaurant_id, str(table_id), changes)
    )


@router.delete("/{table_id}")
async def deactivate_table(table_id: UUID, actor: Admin, db: Db) -> TableOut:
    return await run_db(lambda: service.deactivate_table(db, actor.restaurant_id, str(table_id)))


@router.post("/{table_id}/regenerate-qr")
async def regenerate_qr(table_id: UUID, actor: Admin, db: Db) -> TableOut:
    return await run_db(lambda: service.regenerate_qr(db, actor.restaurant_id, str(table_id)))
