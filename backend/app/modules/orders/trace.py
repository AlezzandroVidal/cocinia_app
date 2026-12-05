"""Trazabilidad: a qué hora pasó cada pedido por cada estado (los sellos los pone el trigger)."""

from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

from supabase import Client

Row = dict[str, Any]
STEPS = (
    ("created_at", "pedido"),
    ("preparing_at", "en preparación"),
    ("ready_at", "listo"),
    ("served_at", "servido"),
)


def _moment(value: str | datetime) -> datetime:
    return value if isinstance(value, datetime) else datetime.fromisoformat(str(value))


def order_steps(db: Client, restaurant_id: str, order_ids: list[str]) -> dict[str, list[Row]]:
    """Pasos ya cumplidos de cada pedido, con hora local y minutos desde que se pidió."""
    if not order_ids:
        return {}
    info = db.table("restaurants").select("timezone").eq("id", restaurant_id).execute().data
    zone = ZoneInfo(info[0]["timezone"])
    columns = ", ".join(["id", *(column for column, _ in STEPS)])
    rows = db.table("orders").select(columns).in_("id", order_ids).execute().data
    traces = {}
    for row in rows:
        start = _moment(row["created_at"])
        steps = []
        for column, label in STEPS:
            if row.get(column):
                at = _moment(row[column])
                minutes = int((at - start).total_seconds() // 60)
                steps.append({"step": label, "at": at.astimezone(zone).strftime("%H:%M"),
                              "minutes_after_order": minutes})  # fmt: skip
        traces[row["id"]] = steps
    return traces
