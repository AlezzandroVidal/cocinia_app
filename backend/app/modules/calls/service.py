from datetime import UTC, datetime
from typing import Any

from supabase import Client

from app.core.errors import not_found
from app.core.pagination import Page

Row = dict[str, Any]
COLUMNS = "id, table_id, session_id, kind, created_at, resolved_at"


def create_call(db: Client, restaurant_id: str, session: Row, kind: str) -> Row:
    pending = (
        db.table("waiter_calls")
        .select(COLUMNS)
        .eq("session_id", session["id"])
        .eq("kind", kind)
        .is_("resolved_at", "null")
        .limit(1)
        .execute()
        .data
    )
    if pending:
        return pending[0]
    row = {
        "restaurant_id": restaurant_id,
        "table_id": session["table_id"],
        "session_id": session["id"],
        "kind": kind,
    }
    return db.table("waiter_calls").insert(row).execute().data[0]


def list_open_calls(db: Client, restaurant_id: str, page: Page) -> list[Row]:
    calls = (
        db.table("waiter_calls")
        .select(COLUMNS)
        .eq("restaurant_id", restaurant_id)
        .is_("resolved_at", "null")
        .order("created_at")
        .range(page.offset, page.last)
        .execute()
        .data
    )
    if not calls:
        return []
    ids = list({c["table_id"] for c in calls})
    rows = db.table("dining_tables").select("id, number").in_("id", ids).execute().data
    numbers = {t["id"]: t["number"] for t in rows}
    return [{**c, "table_number": numbers.get(c["table_id"])} for c in calls]


def resolve_call(db: Client, restaurant_id: str, call_id: str) -> Row:
    rows = (
        db.table("waiter_calls")
        .update({"resolved_at": datetime.now(UTC).isoformat()})
        .eq("id", call_id)
        .eq("restaurant_id", restaurant_id)
        .is_("resolved_at", "null")
        .execute()
        .data
    )
    if not rows:
        raise not_found("Llamado no encontrado o ya atendido")
    return rows[0]
