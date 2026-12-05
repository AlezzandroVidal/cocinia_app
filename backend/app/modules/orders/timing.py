"""Tiempos de cocina: cuánto suele tardar cada plato y cuánto le falta a un pedido.

Con historial real (ready_at) se usa el promedio de los últimos días; sin él, el
tiempo estimado que el admin puso en la carta; sin ninguno, un valor por defecto."""

from collections import defaultdict
from datetime import UTC, datetime, timedelta
from typing import Any

from supabase import Client

Row = dict[str, Any]
DEFAULT_MINUTES = 15
HISTORY_DAYS = 30
MIN_SAMPLES = 3
# Cada pedido por delante en la cola retrasa un poco el nuestro, hasta un tope
MINUTES_PER_ORDER_AHEAD = 2
MAX_QUEUE_DELAY = 20
ACTIVE = ["pending", "preparing"]


def _minutes(start: str, end: str) -> float:
    return (datetime.fromisoformat(end) - datetime.fromisoformat(start)).total_seconds() / 60


def _history_by_item(db: Client, restaurant_id: str, now: datetime) -> dict[str, list[float]]:
    since = (now - timedelta(days=HISTORY_DAYS)).isoformat()
    orders = (
        db.table("orders")
        .select("id, created_at, ready_at")
        .eq("restaurant_id", restaurant_id)
        .gte("created_at", since)
        .execute()
        .data
    )
    took = {o["id"]: _minutes(o["created_at"], o["ready_at"]) for o in orders if o.get("ready_at")}
    samples: dict[str, list[float]] = defaultdict(list)
    if took:
        lines = db.table("order_items").select("order_id, menu_item_id").in_("order_id", list(took))
        for line in lines.execute().data:
            samples[line["menu_item_id"]].append(took[line["order_id"]])
    return samples


def dish_minutes(db: Client, restaurant_id: str, now: datetime | None = None) -> dict[str, Row]:
    """Minutos típicos por plato y de dónde salen: historial, carta o valor por defecto."""
    now = now or datetime.now(UTC)
    history = _history_by_item(db, restaurant_id, now)
    menu = db.table("menu_items").select("id, prep_minutes").eq("restaurant_id", restaurant_id)
    typical: dict[str, Row] = {}
    for item in menu.execute().data:
        seen = history.get(item["id"], [])
        if len(seen) >= MIN_SAMPLES:
            typical[item["id"]] = {"minutes": round(sum(seen) / len(seen)), "basis": "historial"}
        elif item["prep_minutes"]:
            typical[item["id"]] = {"minutes": item["prep_minutes"], "basis": "carta"}
        else:
            typical[item["id"]] = {"minutes": DEFAULT_MINUTES, "basis": "estimado"}
    return typical


def orders_ahead(db: Client, restaurant_id: str, before: str | None = None) -> int:
    """Pedidos en cocina enviados antes que este (o todos, para uno aún no enviado)."""
    query = db.table("orders").select("id").eq("restaurant_id", restaurant_id)
    query = query.in_("status", ACTIVE)
    if before:
        query = query.lt("created_at", before)
    return len(query.execute().data)


def kitchen_load(ahead: int) -> str:
    """Carga de cocina en palabras: el comensal no ve cifras del restaurante."""
    return "alta" if ahead >= 6 else "media" if ahead >= 3 else "baja"


def estimate(order: Row, typical: dict[str, Row], ahead: int, now: datetime) -> Row:
    """Minutos que le faltan a un pedido, como rango, y en qué se basa."""
    if order["status"] in ("ready", "served"):
        return {"remaining": None, "status": order["status"]}
    dishes = [
        typical.get(str(i["menu_item_id"]), {"minutes": DEFAULT_MINUTES}) for i in order["items"]
    ]
    # La cocina prepara en paralelo: manda el plato más lento
    expected = max((d["minutes"] for d in dishes), default=DEFAULT_MINUTES)
    expected += min(ahead * MINUTES_PER_ORDER_AHEAD, MAX_QUEUE_DELAY)
    sent = order["created_at"] if order["status"] != "draft" else None
    elapsed = _minutes(str(sent), now.isoformat()) if sent else 0
    remaining = expected - elapsed
    late = remaining <= 0
    low, high = (1, 5) if late else (max(1, round(remaining * 0.8)), round(remaining * 1.25) + 1)
    bases = {d.get("basis", "estimado") for d in dishes}
    return {
        "remaining_min": low,
        "remaining_max": high,
        "minutes_since_sent": round(elapsed) if sent else None,
        "running_late": late,
        "basis": bases.pop() if len(bases) == 1 else "mixto",
    }
