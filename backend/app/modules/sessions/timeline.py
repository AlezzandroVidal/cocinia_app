from typing import Any

from supabase import Client

from app.modules.calls.service import COLUMNS as CALL_COLUMNS
from app.modules.orders.views import ORDER_COLUMNS, build_views
from app.modules.sessions.service import get_session

Row = dict[str, Any]


def session_timeline(db: Client, restaurant_id: str, session_id: str) -> Row:
    session = get_session(db, restaurant_id, session_id)
    tables = db.table("dining_tables").select("number").eq("id", session["table_id"]).execute()
    orders = (
        db.table("orders")
        .select(ORDER_COLUMNS)
        .eq("session_id", session_id)
        .neq("status", "draft")
        .order("created_at")
        .execute()
        .data
    )
    calls = (
        db.table("waiter_calls")
        .select(CALL_COLUMNS)
        .eq("session_id", session_id)
        .order("created_at")
        .execute()
        .data
    )
    return {
        **session,
        "table_number": tables.data[0]["number"] if tables.data else None,
        "opened_by_staff": session.get("opened_by") is not None,
        "orders": build_views(db, orders),
        "calls": calls,
    }
