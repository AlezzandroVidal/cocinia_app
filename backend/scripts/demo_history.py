import argparse
import random
from datetime import UTC, date, datetime, time, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from supabase import Client

from app.db.client import get_db

MARK = "historial-demo"
SEED = 42
# Picos de almuerzo y cena, como en un restaurante limeño
HOUR_WEIGHTS = {12: 3, 13: 6, 14: 5, 15: 2, 16: 1, 17: 1, 18: 2, 19: 4, 20: 6, 21: 4, 22: 2}
WEEKEND_BOOST = 1.6


def _plan(day: date, rng: random.Random) -> list[int]:
    base = rng.randint(8, 16) * (WEEKEND_BOOST if day.weekday() >= 4 else 1)
    hours, weights = zip(*HOUR_WEIGHTS.items(), strict=True)
    return rng.choices(hours, weights=weights, k=round(base))


def build_history(
    db: Client, restaurant_id: str, days: int, today: date, rng: random.Random
) -> list[dict[str, Any]]:
    zone = ZoneInfo(
        db.table("restaurants")
        .select("timezone")
        .eq("id", restaurant_id)
        .execute()
        .data[0]["timezone"]
    )
    tables = (
        db.table("dining_tables")
        .select("id")
        .eq("restaurant_id", restaurant_id)
        .eq("is_active", True)
        .execute()
        .data
    )
    menu = (
        db.table("menu_items").select("id, price").eq("restaurant_id", restaurant_id).execute().data
    )
    orders = []
    for offset in range(days, 0, -1):
        day = today - timedelta(days=offset)
        if day.weekday() == 0:  # lunes cerrado
            continue
        for hour in _plan(day, rng):
            moment = datetime.combine(day, time(hour, rng.randint(0, 59)), zone)
            lines = [
                {
                    "menu_item_id": item["id"],
                    "quantity": rng.randint(1, 3),
                    "unit_price": item["price"],
                }
                for item in rng.sample(menu, k=rng.randint(1, min(4, len(menu))))
            ]
            orders.append(
                {
                    "table_id": rng.choice(tables)["id"],
                    "created_at": moment.astimezone(UTC).isoformat(),
                    "lines": lines,
                }
            )
    return orders


def write_history(db: Client, restaurant_id: str, orders: list[dict[str, Any]]) -> int:
    db.table("orders").delete().eq("restaurant_id", restaurant_id).eq("notes", MARK).execute()
    for order in orders:
        row = {
            "restaurant_id": restaurant_id,
            "table_id": order["table_id"],
            "status": "served",
            "notes": MARK,
            "created_at": order["created_at"],
            "updated_at": order["created_at"],
        }
        order_id = db.table("orders").insert(row).execute().data[0]["id"]
        items = [
            {**line, "order_id": order_id, "restaurant_id": restaurant_id}
            for line in order["lines"]
        ]
        db.table("order_items").insert(items).execute()
    return len(orders)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Genera pedidos servidos de ejemplo para los reportes"
    )
    parser.add_argument("--restaurant", default="demo")
    parser.add_argument("--days", type=int, default=30)
    parser.add_argument("--clear", action="store_true", help="Solo borra el historial de ejemplo")
    args = parser.parse_args()
    db = get_db()
    restaurant_id = (
        db.table("restaurants").select("id").eq("slug", args.restaurant).execute().data[0]["id"]
    )
    orders = (
        []
        if args.clear
        else build_history(db, restaurant_id, args.days, date.today(), random.Random(SEED))
    )
    print(f"Pedidos de ejemplo: {write_history(db, restaurant_id, orders)}")


if __name__ == "__main__":
    main()
