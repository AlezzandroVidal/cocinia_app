"""Tiempos de cocina: cuánto suele tardar cada plato y cuánto le falta a un pedido.

Cada plato parte del tiempo de la carta (o un valor por defecto). El historial real
(ready_at) no se reparte por plato, porque un pedido junta platos rápidos y lentos:
mide cuánto más lenta o rápida va la cocina que la carta y ajusta todos los tiempos."""

from collections import defaultdict
from datetime import UTC, datetime, timedelta
from statistics import median
from typing import Any

from supabase import Client

Row = dict[str, Any]
DEFAULT_MINUTES = 15
HISTORY_DAYS = 30
MIN_SAMPLES = 5
# La calibración nunca deforma la carta más allá de estos límites
PACE_LIMITS = (0.7, 2.0)
# Cada pedido por delante en la cola retrasa un poco el nuestro, hasta un tope
MINUTES_PER_ORDER_AHEAD = 2
MAX_QUEUE_DELAY = 20
ACTIVE = ["pending", "preparing"]


def _minutes(start: str, end: str) -> float:
    return (datetime.fromisoformat(end) - datetime.fromisoformat(start)).total_seconds() / 60


def _expected(item_ids: list[str], prep: dict[str, int]) -> int:
    """Minutos según la carta: la cocina trabaja en paralelo, manda el plato más lento."""
    return max((prep.get(i, DEFAULT_MINUTES) for i in item_ids), default=DEFAULT_MINUTES)


def _kitchen_pace(db: Client, restaurant_id: str, prep: dict[str, int], now: datetime) -> float:
    """Tiempo real ÷ tiempo de carta, mediana de los últimos días (1 sin historial)."""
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
    if len(took) < MIN_SAMPLES:
        return 1.0
    items: dict[str, list[str]] = defaultdict(list)
    lines = db.table("order_items").select("order_id, menu_item_id").in_("order_id", list(took))
    for line in lines.execute().data:
        items[line["order_id"]].append(line["menu_item_id"])
    ratios = [took[o] / _expected(ids, prep) for o, ids in items.items()]
    low, high = PACE_LIMITS
    return min(max(median(ratios), low), high) if len(ratios) >= MIN_SAMPLES else 1.0


def dish_minutes(db: Client, restaurant_id: str, now: datetime | None = None) -> dict[str, Row]:
    """Minutos típicos por plato y de dónde salen: carta ajustada por historial, o estimado."""
    now = now or datetime.now(UTC)
    query = db.table("menu_items").select("id, prep_minutes").eq("restaurant_id", restaurant_id)
    menu = query.execute().data
    prep = {m["id"]: m["prep_minutes"] or DEFAULT_MINUTES for m in menu}
    known = {m["id"] for m in menu if m["prep_minutes"]}
    pace = _kitchen_pace(db, restaurant_id, prep, now)
    calibrated = "historial" if pace != 1.0 else "carta"
    return {
        item_id: {
            "minutes": max(1, round(minutes * pace)),
            "basis": calibrated if item_id in known else "estimado",
        }
        for item_id, minutes in prep.items()
    }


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
