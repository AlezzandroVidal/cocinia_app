from decimal import Decimal
from typing import Any

from supabase import Client

from app.core.money import to_money
from app.modules.sessions.bill import compute_totals
from app.modules.sessions.service import get_session

Row = dict[str, Any]
BILLABLE_STATUSES = ["pending", "preparing", "ready", "served"]


def _billable_items(db: Client, session_id: str) -> list[Row]:
    orders = db.table("orders").select("id").eq("session_id", session_id)
    order_ids = [o["id"] for o in orders.in_("status", BILLABLE_STATUSES).execute().data]
    if not order_ids:
        return []
    query = db.table("order_items").select("menu_item_id, quantity, unit_price")
    return query.in_("order_id", order_ids).execute().data


def _lines(db: Client, items: list[Row]) -> list[Row]:
    ids = list({i["menu_item_id"] for i in items})
    names = {
        m["id"]: m["name"]
        for m in db.table("menu_items").select("id, name").in_("id", ids).execute().data
    }
    grouped: dict[tuple[str, Decimal], int] = {}
    for item in items:
        key = (item["menu_item_id"], to_money(item["unit_price"]))
        grouped[key] = grouped.get(key, 0) + item["quantity"]
    return [
        {
            "name": names.get(item_id, "Plato"),
            "quantity": quantity,
            "unit_price": price,
            "amount": price * quantity,
        }
        for (item_id, price), quantity in grouped.items()
    ]


def build_bill(db: Client, restaurant_id: str, session_id: str) -> Row:
    session = get_session(db, restaurant_id, session_id)
    restaurant = (
        db.table("restaurants")
        .select("currency, tax_rate, service_rate")
        .eq("id", restaurant_id)
        .limit(1)
        .execute()
        .data[0]
    )
    items = _billable_items(db, session_id)
    lines = _lines(db, items) if items else []
    totals = compute_totals(
        [line["amount"] for line in lines],
        Decimal(str(restaurant["tax_rate"])),
        Decimal(str(restaurant["service_rate"])),
    )
    return {
        "session_id": session["id"],
        "table_id": session["table_id"],
        "currency": restaurant["currency"],
        "lines": lines,
        **totals.__dict__,
    }
