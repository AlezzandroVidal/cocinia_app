from decimal import Decimal
from typing import Any

from supabase import Client

from app.core.money import to_money

Row = dict[str, Any]
BATCH = 100
ORDER_COLUMNS = "id, table_id, session_id, status, source, notes, created_at, updated_at"


def _items_by_order(db: Client, order_ids: list[str]) -> dict[str, list[Row]]:
    columns = "id, order_id, menu_item_id, quantity, unit_price, notes"
    # Por lotes: una lista larga de ids no cabe en la URL de PostgREST
    items = []
    for start in range(0, len(order_ids), BATCH):
        chunk = order_ids[start : start + BATCH]
        items += db.table("order_items").select(columns).in_("order_id", chunk).execute().data
    dishes: dict[str, Row] = {}
    if items:
        ids = list({i["menu_item_id"] for i in items})
        rows = db.table("menu_items").select("id, name, image_url").in_("id", ids).execute().data
        dishes = {m["id"]: m for m in rows}
    grouped: dict[str, list[Row]] = {oid: [] for oid in order_ids}
    for item in items:
        dish = dishes.get(item["menu_item_id"], {})
        line = {**item, "name": dish.get("name", "Plato"), "image_url": dish.get("image_url")}
        grouped[item["order_id"]].append(line)
    return grouped


def _table_numbers(db: Client, table_ids: list[str]) -> dict[str, int]:
    rows = db.table("dining_tables").select("id, number").in_("id", table_ids).execute().data
    return {t["id"]: t["number"] for t in rows}


def build_views(db: Client, orders: list[Row]) -> list[Row]:
    if not orders:
        return []
    items = _items_by_order(db, [o["id"] for o in orders])
    numbers = _table_numbers(db, list({o["table_id"] for o in orders}))
    views = []
    for order in orders:
        lines = items[order["id"]]
        total = sum((to_money(i["unit_price"]) * i["quantity"] for i in lines), Decimal(0))
        views.append(
            {
                **order,
                "table_number": numbers.get(order["table_id"]),
                "items": lines,
                "total": total,
            }
        )
    return views


def build_view(db: Client, order: Row) -> Row:
    return build_views(db, [order])[0]
