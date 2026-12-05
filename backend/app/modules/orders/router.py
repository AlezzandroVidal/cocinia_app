from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from supabase import Client

from app.core.deps import STAFF, Actor, require_roles
from app.core.errors import DomainError
from app.core.pagination import Page, page_params
from app.core.periods import Period, period_params
from app.db.client import get_db, run_db
from app.modules.orders import history, service
from app.modules.orders.schemas import (
    ConfirmIn,
    DraftItemIn,
    DraftNotesIn,
    OrderHistoryOut,
    OrderOut,
    StatusIn,
)
from app.modules.orders.status import OrderStatus
from app.modules.sessions.service import require_open_session

router = APIRouter(prefix="/orders", tags=["orders"])

Db = Annotated[Client, Depends(get_db)]
Staff = Annotated[Actor, Depends(require_roles(*STAFF))]
Ordering = Annotated[Actor, Depends(require_roles("customer", "waiter", "admin"))]


def _session(db: Client, actor: Actor, table_id: UUID | None) -> dict[str, Any]:
    if actor.is_customer:
        return {"id": actor.session_id, "table_id": actor.table_id}
    if table_id is None:
        raise DomainError("table_required", "Indica la mesa")
    return require_open_session(db, actor.restaurant_id, str(table_id))


@router.get("/draft")
async def get_draft(actor: Ordering, db: Db, table_id: UUID | None = None) -> OrderOut | None:
    return await run_db(lambda: service.get_draft(db, _session(db, actor, table_id)))


@router.post("/draft/items", status_code=201)
async def add_item(body: DraftItemIn, actor: Ordering, db: Db) -> OrderOut:
    def work():
        session = _session(db, actor, body.table_id)
        item_id = str(body.menu_item_id)
        return service.add_item(
            db, actor.restaurant_id, session, item_id, body.quantity, body.notes
        )

    return await run_db(work)


@router.put("/draft/notes")
async def set_draft_notes(body: DraftNotesIn, actor: Ordering, db: Db) -> OrderOut:
    notes = (body.notes or "").strip() or None

    def work():
        session = _session(db, actor, body.table_id)
        return service.set_draft_notes(db, actor.restaurant_id, session, notes)

    return await run_db(work)


@router.delete("/draft/items/{line_id}")
async def remove_item(
    line_id: UUID, actor: Ordering, db: Db, table_id: UUID | None = None
) -> OrderOut:
    return await run_db(
        lambda: service.remove_item(db, _session(db, actor, table_id), str(line_id))
    )


@router.post("/{order_id}/confirm")
async def confirm(
    order_id: UUID, actor: Ordering, db: Db, body: ConfirmIn | None = None
) -> OrderOut:
    session_id = actor.session_id if actor.is_customer else None
    # Origen para medir la conversión del bot; el personal siempre cuenta como "staff"
    source = (body or ConfirmIn()).source if actor.is_customer else "staff"
    return await run_db(
        lambda: service.confirm(db, actor.restaurant_id, str(order_id), session_id, source)
    )


@router.get("/mine")
async def my_orders(
    actor: Annotated[Actor, Depends(require_roles("customer"))], db: Db
) -> list[OrderOut]:
    session_id = actor.session_id or ""
    return await run_db(lambda: service.list_session_orders(db, session_id))


@router.get("")
async def list_orders(
    actor: Staff,
    db: Db,
    page: Annotated[Page, Depends(page_params)],
    status: Annotated[list[OrderStatus], Query()] = [],  # noqa: B006
) -> list[OrderOut]:
    statuses = list(status)
    return await run_db(lambda: service.list_orders(db, actor.restaurant_id, statuses, page))


@router.get("/history")
async def order_history(
    actor: Staff,
    db: Db,
    page: Annotated[Page, Depends(page_params)],
    period: Annotated[Period | None, Depends(period_params)],
    status: Annotated[list[OrderStatus], Query()] = [],  # noqa: B006
    table_id: UUID | None = None,
) -> OrderHistoryOut:
    """Historial por fechas locales (`start`, `end`); sin fechas, el día de hoy."""
    rid = actor.restaurant_id
    chosen = period or history.today(db, rid)
    table = str(table_id) if table_id else None
    return await run_db(lambda: history.order_history(db, rid, chosen, list(status), page, table))


@router.patch("/{order_id}/status")
async def change_status(order_id: UUID, body: StatusIn, actor: Staff, db: Db) -> OrderOut:
    rid, role = actor.restaurant_id, actor.role
    return await run_db(lambda: service.change_status(db, rid, str(order_id), body.status, role))
