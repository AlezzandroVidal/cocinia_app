from datetime import UTC, datetime
from typing import Any
from zoneinfo import ZoneInfo

from supabase import Client

from app.core.errors import conflict, not_found
from app.modules.restaurants.hours import is_open

Row = dict[str, Any]
PUBLIC_COLUMNS = "id, name, slug, currency, timezone, opening_hours"


def get_public_info(db: Client, restaurant_id: str, now: datetime | None = None) -> Row:
    rows = (
        db.table("restaurants")
        .select(PUBLIC_COLUMNS)
        .eq("id", restaurant_id)
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise not_found("Restaurante no encontrado")
    restaurant = rows[0]
    local_now = (now or datetime.now(UTC)).astimezone(ZoneInfo(restaurant["timezone"]))
    return {**restaurant, "is_open": is_open(restaurant["opening_hours"] or {}, local_now)}


def id_by_slug(db: Client, slug: str) -> str:
    rows = db.table("restaurants").select("id").eq("slug", slug).limit(1).execute().data
    if not rows:
        raise not_found("Restaurante no encontrado")
    return rows[0]["id"]


def ensure_open(db: Client, restaurant_id: str, now: datetime | None = None) -> None:
    if not get_public_info(db, restaurant_id, now)["is_open"]:
        raise conflict("restaurant_closed", "El restaurante está cerrado en este momento")
