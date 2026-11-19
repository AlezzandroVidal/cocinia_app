from collections import Counter, defaultdict
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from typing import Any
from zoneinfo import ZoneInfo

from supabase import Client

from app.core.money import to_money

Row = dict[str, Any]
SOLD = ["pending", "preparing", "ready", "served"]
TOP_ITEMS = 5


def _orders(db: Client, restaurant_id: str, since: datetime) -> list[Row]:
    return (
        db.table("orders")
        .select("id, created_at")
        .eq("restaurant_id", restaurant_id)
        .in_("status", SOLD)
        .gte("created_at", since.astimezone(UTC).isoformat())
        .execute()
        .data
    )


def order_lines(db: Client, order_ids: list[str]) -> list[Row]:
    if not order_ids:
        return []
    columns = "order_id, menu_item_id, quantity, unit_price"
    items = db.table("order_items").select(columns).in_("order_id", order_ids).execute().data
    ids = list({i["menu_item_id"] for i in items})
    names = {
        m["id"]: m["name"]
        for m in db.table("menu_items").select("id, name").in_("id", ids).execute().data
    }
    return [{**i, "name": names.get(i["menu_item_id"], "Plato")} for i in items]


def sales_report(db: Client, restaurant_id: str, days: int, today: date | None = None) -> Row:
    info = db.table("restaurants").select("timezone").eq("id", restaurant_id).execute().data[0]
    zone = ZoneInfo(info["timezone"])
    today = today or datetime.now(zone).date()
    first_day = today - timedelta(days=days - 1)
    orders = _orders(db, restaurant_id, datetime.combine(first_day, datetime.min.time(), zone))
    local = {o["id"]: datetime.fromisoformat(str(o["created_at"])).astimezone(zone) for o in orders}
    lines = order_lines(db, list(local))

    order_totals: dict[str, Decimal] = defaultdict(Decimal)
    by_item: dict[str, list] = defaultdict(lambda: [0, Decimal(0)])
    for line in lines:
        amount = to_money(line["unit_price"]) * line["quantity"]
        order_totals[line["order_id"]] += amount
        by_item[line["name"]][0] += line["quantity"]
        by_item[line["name"]][1] += amount

    by_day = {first_day + timedelta(days=i): [0, Decimal(0)] for i in range(days)}
    hours: Counter[int] = Counter()
    for order_id, moment in local.items():
        bucket = by_day.setdefault(moment.date(), [0, Decimal(0)])
        bucket[0] += 1
        bucket[1] += order_totals[order_id]
        hours[moment.hour] += 1

    total = sum(order_totals.values(), Decimal(0))
    top = sorted(by_item.items(), key=lambda kv: (-kv[1][0], kv[0]))[:TOP_ITEMS]
    return {
        "days": days,
        "total": total,
        "orders": len(orders),
        "average_ticket": to_money(total / len(orders)) if orders else Decimal(0),
        "by_day": [
            {"date": d, "orders": v[0], "total": v[1]}
            for d, v in sorted(by_day.items())
            if d >= first_day
        ],
        "top_items": [{"name": name, "quantity": q, "total": t} for name, (q, t) in top],
        "by_hour": [{"hour": h, "orders": hours[h]} for h in sorted(hours)],
    }
