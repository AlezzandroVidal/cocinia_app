from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from supabase import Client

from app.core.deps import Actor, require_roles
from app.db.client import get_db, run_db
from app.modules.staff import service
from app.modules.staff.schemas import StaffInvite, StaffInvited, StaffOut, StaffUpdate

router = APIRouter(prefix="/staff", tags=["staff"])

Db = Annotated[Client, Depends(get_db)]
Admin = Annotated[Actor, Depends(require_roles("admin"))]


@router.get("")
async def list_staff(actor: Admin, db: Db) -> list[StaffOut]:
    return await run_db(lambda: service.list_staff(db, actor.restaurant_id))


@router.post("", status_code=201)
async def invite_staff(body: StaffInvite, actor: Admin, db: Db) -> StaffInvited:
    return await run_db(
        lambda: service.invite_staff(db, actor.restaurant_id, body.email, body.full_name, body.role)
    )


@router.patch("/{staff_id}")
async def update_staff(staff_id: UUID, body: StaffUpdate, actor: Admin, db: Db) -> StaffOut:
    changes = body.model_dump(exclude_none=True)
    rid, uid = actor.restaurant_id, actor.user_id or ""
    return await run_db(lambda: service.update_staff(db, rid, uid, str(staff_id), changes))
