import argparse
import random
from datetime import UTC, datetime, timedelta
from typing import Any

from supabase import Client

from app.db.client import get_db

Row = dict[str, Any]
MARK = "servicio-demo"
# Hora de cada estado ya alcanzado, en minutos desde que se envió
_PREPARING, _READY, _SERVED = ("preparing_at", 2), ("ready_at", 14), ("served_at", 17)
STAMPS = {
    "preparing": [_PREPARING],
    "ready": [_PREPARING, _READY],
    "served": [_PREPARING, _READY, _SERVED],
}
SEED = 7
# (minutos desde que se pidió, estado) de las mesas abiertas ahora mismo
LIVE = [
    (3, "pending"),
    (9, "pending"),
    (14, "preparing"),
    (24, "preparing"),
    (19, "ready"),
    (36, "served"),
]
# Visitas ya cerradas hoy: (horas atrás, duración en minutos, pedidos)
CLOSED_VISITS = [(5, 55, 2), (4, 70, 3), (3, 40, 1), (2, 65, 2)]


def _iso(moment: datetime) -> str:
    return moment.astimezone(UTC).isoformat()


def _lines(menu: list[Row], rng: random.Random) -> list[Row]:
    picked = rng.sample(menu, k=rng.randint(1, min(3, len(menu))))
    return [
        {"menu_item_id": m["id"], "quantity": rng.randint(1, 2), "unit_price": m["price"]}
        for m in picked
    ]


def _insert_order(db: Client, rid: str, session: Row, status: str, at: datetime, lines: list[Row]):
    row = {
        "restaurant_id": rid,
        "table_id": session["table_id"],
        "session_id": session["id"],
        "status": status,
        "source": "menu",
        "demo_tag": MARK,
        "created_at": _iso(at),
        "updated_at": _iso(at + timedelta(minutes=5)),
        **{column: _iso(at + timedelta(minutes=m)) for column, m in STAMPS.get(status, [])},
    }
    order_id = db.table("orders").insert(row).execute().data[0]["id"]
    items = [{**line, "order_id": order_id, "restaurant_id": rid} for line in lines]
    db.table("order_items").insert(items).execute()


def _open_session(db: Client, rid: str, table_id: str, opened_at: datetime) -> Row:
    rows = (
        db.table("table_sessions")
        .select("id, table_id")
        .eq("table_id", table_id)
        .is_("closed_at", "null")
        .execute()
        .data
    )
    if rows:
        return rows[0]
    row = {"restaurant_id": rid, "table_id": table_id, "opened_at": _iso(opened_at)}
    return db.table("table_sessions").insert(row).execute().data[0]


def clear(db: Client, rid: str) -> None:
    db.table("orders").delete().eq("restaurant_id", rid).eq("demo_tag", MARK).execute()


def build_service(db: Client, rid: str, now: datetime, rng: random.Random) -> int:
    clear(db, rid)
    tables = (
        db.table("dining_tables")
        .select("id")
        .eq("restaurant_id", rid)
        .eq("is_active", True)
        .order("number")
        .execute()
        .data
    )
    menu = db.table("menu_items").select("id, price").eq("restaurant_id", rid).execute().data
    count = 0
    for index, (minutes, status) in enumerate(LIVE):
        table = tables[index % len(tables)]
        at = now - timedelta(minutes=minutes)
        session = _open_session(db, rid, table["id"], at - timedelta(minutes=5))
        _insert_order(db, rid, session, status, at, _lines(menu, rng))
        count += 1
    for index, (hours, duration, orders) in enumerate(CLOSED_VISITS):
        table = tables[(len(LIVE) + index) % len(tables)]
        opened = now - timedelta(hours=hours)
        session = {
            "restaurant_id": rid,
            "table_id": table["id"],
            "opened_at": _iso(opened),
            "closed_at": _iso(opened + timedelta(minutes=duration)),
        }
        session = db.table("table_sessions").insert(session).execute().data[0]
        for n in range(orders):
            at = opened + timedelta(minutes=5 + n * 15)
            _insert_order(db, rid, session, "served", at, _lines(menu, rng))
            count += 1
    return count


def main() -> None:
    parser = argparse.ArgumentParser(description="Pedidos de ejemplo del servicio de hoy")
    parser.add_argument("--restaurant", default="demo")
    parser.add_argument("--clear", action="store_true", help="Solo borra los pedidos de ejemplo")
    args = parser.parse_args()
    db = get_db()
    rid = db.table("restaurants").select("id").eq("slug", args.restaurant).execute().data[0]["id"]
    if args.clear:
        clear(db, rid)
        print("Pedidos de ejemplo del servicio borrados")
        return
    now = datetime.now(UTC)
    print(f"Pedidos de ejemplo del servicio: {build_service(db, rid, now, random.Random(SEED))}")


if __name__ == "__main__":
    main()
