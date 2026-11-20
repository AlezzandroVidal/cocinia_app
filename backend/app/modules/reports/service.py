from collections import Counter, defaultdict
from datetime import date, datetime
from decimal import Decimal
from typing import Any
from zoneinfo import ZoneInfo

from supabase import Client

from app.core.money import to_money
from app.core.periods import Period

Row = dict[str, Any]
SOLD = ["pending", "preparing", "ready", "served"]
TOP_ITEMS = 5
# PostgREST limita filas por respuesta y el largo de la URL: se lee por lotes
PAGE = 1000
BATCH = 100


def _orders(db: Client, restaurant_id: str, since: str, until: str) -> list[Row]:
    rows: list[Row] = []
    while True:
        page = (
            db.table("orders")
            .select("id, table_id, created_at")
            .eq("restaurant_id", restaurant_id)
            .in_("status", SOLD)
            .gte("created_at", since)
            .lt("created_at", until)
            .order("created_at")
            .range(len(rows), len(rows) + PAGE - 1)
            .execute()
            .data
        )
        rows += page
        if len(page) < PAGE:
            return rows


def order_lines(db: Client, order_ids: list[str]) -> list[Row]:
    if not order_ids:
        return []
    columns = "order_id, menu_item_id, quantity, unit_price"
    items: list[Row] = []
    for start in range(0, len(order_ids), BATCH):
        chunk = order_ids[start : start + BATCH]
        items += db.table("order_items").select(columns).in_("order_id", chunk).execute().data
    ids = list({i["menu_item_id"] for i in items})
    names = {
        m["id"]: m["name"]
        for m in db.table("menu_items").select("id, name").in_("id", ids).execute().data
    }
    return [{**i, "name": names.get(i["menu_item_id"], "Plato")} for i in items]


def _table_numbers(db: Client, restaurant_id: str) -> dict[str, int]:
    rows = db.table("dining_tables").select("id, number").eq("restaurant_id", restaurant_id)
    return {t["id"]: t["number"] for t in rows.execute().data}


def sales_report(
    db: Client,
    restaurant_id: str,
    days: int = 7,
    today: date | None = None,
    period: Period | None = None,
) -> Row:
    info = db.table("restaurants").select("timezone").eq("id", restaurant_id).execute().data[0]
    zone = ZoneInfo(info["timezone"])
    period = period or Period.last_days(days, today or datetime.now(zone).date())
    orders = _orders(db, restaurant_id, *period.bounds(info["timezone"]))
    local = {o["id"]: datetime.fromisoformat(str(o["created_at"])).astimezone(zone) for o in orders}
    lines = order_lines(db, list(local))

    order_totals: dict[str, Decimal] = defaultdict(Decimal)
    by_item: dict[str, list] = defaultdict(lambda: [0, Decimal(0)])
    for line in lines:
        amount = to_money(line["unit_price"]) * line["quantity"]
        order_totals[line["order_id"]] += amount
        by_item[line["name"]][0] += line["quantity"]
        by_item[line["name"]][1] += amount

    by_day = {day: [0, Decimal(0)] for day in period.dates()}
    by_table: dict[str, list] = defaultdict(lambda: [0, Decimal(0)])
    hours: Counter[int] = Counter()
    for order in orders:
        moment, amount = local[order["id"]], order_totals[order["id"]]
        day_bucket = by_day.setdefault(moment.date(), [0, Decimal(0)])
        for bucket in (day_bucket, by_table[order["table_id"]]):
            bucket[0] += 1
            bucket[1] += amount
        hours[moment.hour] += 1
    numbers = _table_numbers(db, restaurant_id)

    total = sum(order_totals.values(), Decimal(0))
    top = sorted(by_item.items(), key=lambda kv: (-kv[1][0], kv[0]))[:TOP_ITEMS]
    return {
        "days": period.days,
        "start": period.start,
        "end": period.end,
        "total": total,
        "orders": len(orders),
        "average_ticket": to_money(total / len(orders)) if orders else Decimal(0),
        "by_day": [
            {"date": d, "orders": v[0], "total": v[1]}
            for d, v in sorted(by_day.items())
            if period.start <= d <= period.end
        ],
        "by_table": sorted(
            (
                {"table_number": numbers.get(tid, 0), "orders": v[0], "total": v[1]}
                for tid, v in by_table.items()
            ),
            key=lambda row: row["table_number"],
        ),
        "top_items": [{"name": name, "quantity": q, "total": t} for name, (q, t) in top],
        "by_hour": [{"hour": h, "orders": hours[h]} for h in sorted(hours)],
    }
