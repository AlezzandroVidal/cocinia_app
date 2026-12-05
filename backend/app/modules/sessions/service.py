from datetime import UTC, datetime
from typing import Any

from supabase import Client

from app.core.errors import conflict, not_found
from app.modules.calls.service import create_call
from app.modules.restaurants.service import ensure_open

Row = dict[str, Any]
COLUMNS = "id, restaurant_id, table_id, opened_at, closed_at, opened_by"
ACTIVE_ORDER_STATUSES = ["pending", "preparing", "ready"]


def _now() -> str:
    return datetime.now(UTC).isoformat()


def find_open_session(db: Client, restaurant_id: str, table_id: str) -> Row | None:
    rows = (
        db.table("table_sessions")
        .select(COLUMNS)
        .eq("restaurant_id", restaurant_id)
        .eq("table_id", table_id)
        .is_("closed_at", "null")
        .limit(1)
        .execute()
        .data
    )
    return rows[0] if rows else None


def require_open_session(db: Client, restaurant_id: str, table_id: str) -> Row:
    session = find_open_session(db, restaurant_id, table_id)
    if session is None:
        raise conflict("no_open_session", "La mesa no está abierta")
    return session


def _insert_session(db: Client, table: Row, opened_by: str | None) -> Row:
    row = {"restaurant_id": table["restaurant_id"], "table_id": table["id"], "opened_by": opened_by}
    return db.table("table_sessions").insert(row).execute().data[0]


def _active_table(db: Client, filters: Row) -> Row:
    query = db.table("dining_tables").select("id, restaurant_id, number").eq("is_active", True)
    for column, value in filters.items():
        query = query.eq(column, value)
    rows = query.limit(1).execute().data
    if not rows:
        raise not_found("Mesa no encontrada")
    return rows[0]


def open_session(db: Client, restaurant_id: str, table_id: str, opened_by: str | None) -> Row:
    table = _active_table(db, {"id": table_id, "restaurant_id": restaurant_id})
    if find_open_session(db, restaurant_id, table_id):
        raise conflict("session_already_open", "La mesa ya está abierta")
    return _insert_session(db, table, opened_by)


def _claim_first_guest(db: Client, session: Row) -> bool:
    """True si es el primer comensal de una mesa que abrió el personal."""
    if session["opened_by"] is None:
        return False
    # Condicional: si dos escanean a la vez, solo uno entra sin aviso
    claimed = (
        db.table("table_sessions")
        .update({"guest_joined_at": _now()})
        .eq("id", session["id"])
        .is_("guest_joined_at", "null")
        .execute()
        .data
    )
    return bool(claimed)


def session_for_qr(db: Client, qr_token: str) -> tuple[Row, Row, bool]:
    """Devuelve la mesa, su sesión y si ya estaba ocupada."""
    table = _active_table(db, {"qr_token": qr_token})
    session = find_open_session(db, table["restaurant_id"], table["id"])
    if session and _claim_first_guest(db, session):
        # El mozo abrió la mesa para este comensal: no es un intruso
        return table, session, False
    if session:
        # Otro escaneo en una mesa ocupada se avisa al personal para poder verificarlo
        create_call(db, table["restaurant_id"], session, "scan")
        return table, session, True
    # Solo se bloquea abrir mesas nuevas: quien ya está sentado puede seguir pidiendo
    ensure_open(db, table["restaurant_id"])
    return table, _insert_session(db, table, None), False


def list_open_sessions(db: Client, restaurant_id: str) -> list[Row]:
    query = db.table("table_sessions").select(COLUMNS).eq("restaurant_id", restaurant_id)
    return query.is_("closed_at", "null").order("opened_at").execute().data


def get_session(db: Client, restaurant_id: str, session_id: str) -> Row:
    rows = (
        db.table("table_sessions")
        .select(COLUMNS)
        .eq("id", session_id)
        .eq("restaurant_id", restaurant_id)
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise not_found("Sesión no encontrada")
    return rows[0]


def close_session(db: Client, restaurant_id: str, session_id: str) -> Row:
    session = get_session(db, restaurant_id, session_id)
    if session["closed_at"] is not None:
        return session
    active = (
        db.table("orders")
        .select("id")
        .eq("session_id", session_id)
        .in_("status", ACTIVE_ORDER_STATUSES)
        .limit(1)
        .execute()
        .data
    )
    if active:
        raise conflict("session_has_active_orders", "Hay pedidos sin servir en la mesa")
    now = _now()
    (
        db.table("orders")
        .update({"status": "cancelled"})
        .eq("session_id", session_id)
        .eq("status", "draft")
        .execute()
    )
    (
        db.table("waiter_calls")
        .update({"resolved_at": now})
        .eq("session_id", session_id)
        .is_("resolved_at", "null")
        .execute()
    )
    closed = db.table("table_sessions").update({"closed_at": now}).eq("id", session_id).execute()
    return closed.data[0]
