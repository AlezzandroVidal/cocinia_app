from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

from supabase import Client

from app.core.pagination import Page
from app.core.periods import Period
from app.modules.orders.views import ORDER_COLUMNS, build_views

Row = dict[str, Any]


def _timezone(db: Client, restaurant_id: str) -> str:
    rows = db.table("restaurants").select("timezone").eq("id", restaurant_id).execute().data
    return rows[0]["timezone"]


def today(db: Client, restaurant_id: str) -> Period:
    day = datetime.now(ZoneInfo(_timezone(db, restaurant_id))).date()
    return Period(day, day)


def order_history(
    db: Client,
    restaurant_id: str,
    period: Period,
    statuses: list[str],
    page: Page,
    table_id: str | None = None,
) -> Row:
    """Pedidos enviados a cocina en el periodo, del más reciente al más antiguo, y su total."""
    since, until = period.bounds(_timezone(db, restaurant_id))
    query = (
        db.table("orders")
        .select(ORDER_COLUMNS, count="exact")
        .eq("restaurant_id", restaurant_id)
        .neq("status", "draft")
        .gte("created_at", since)
        .lt("created_at", until)
    )
    if statuses:
        query = query.in_("status", statuses)
    if table_id:
        query = query.eq("table_id", table_id)
    result = query.order("created_at", desc=True).range(page.offset, page.last).execute()
    return {"items": build_views(db, result.data), "total": result.count or 0}
