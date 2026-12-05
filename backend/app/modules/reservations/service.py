from datetime import UTC, date, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from postgrest.exceptions import APIError
from supabase import Client

from app.core.errors import DomainError, conflict, not_found
from app.core.periods import Period
from app.modules.reservations.slots import candidate_slots, fits_hours

Row = dict[str, Any]
ACTIVE = ["pending", "confirmed", "seated"]
COLUMNS = (
    "id, table_id, guest_name, email, phone, party_size, starts_at, ends_at, area, status, notes"
)
EXCLUSION_VIOLATION = "23P01"


def iso(moment: datetime) -> str:
    return moment.astimezone(UTC).isoformat()


def restaurant_info(db: Client, restaurant_id: str) -> Row:
    columns = "name, timezone, opening_hours, latitude, longitude"
    return db.table("restaurants").select(columns).eq("id", restaurant_id).execute().data[0]


def localize(info: Row, moment: datetime) -> datetime:
    zone = ZoneInfo(info["timezone"])
    return moment.replace(tzinfo=zone) if moment.tzinfo is None else moment.astimezone(zone)


def _busy_tables(db: Client, restaurant_id: str, start: datetime, end: datetime) -> set[str]:
    rows = (
        db.table("reservations")
        .select("table_id")
        .eq("restaurant_id", restaurant_id)
        .in_("status", ACTIVE)
        .lt("starts_at", iso(end))
        .gt("ends_at", iso(start))
        .execute()
        .data
    )
    return {r["table_id"] for r in rows}


def find_table(
    db: Client, restaurant_id: str, start: datetime, end: datetime, party: int, area: str
) -> Row | None:
    query = (
        db.table("dining_tables")
        .select("id, number, seats, area")
        .eq("restaurant_id", restaurant_id)
    )
    query = query.eq("is_active", True).gte("seats", party)
    if area != "any":
        query = query.eq("area", area)
    busy = _busy_tables(db, restaurant_id, start, end)
    # La mesa más chica que alcance, para no ocupar una grande con dos personas
    tables = sorted(query.execute().data, key=lambda t: (t["seats"], t["number"]))
    return next((t for t in tables if t["id"] not in busy), None)


def create_reservation(
    db: Client, restaurant_id: str, data: Row, minutes: int, now: datetime | None = None
) -> Row:
    info = restaurant_info(db, restaurant_id)
    start = localize(info, data["starts_at"])
    if start <= (now or datetime.now(UTC)):
        raise DomainError("past_time", "Elige una fecha y hora futura")
    if not fits_hours(info["opening_hours"] or {}, start.replace(tzinfo=None), minutes):
        raise conflict("outside_hours", "A esa hora el restaurante está cerrado")
    end = start + timedelta(minutes=minutes)
    table = find_table(db, restaurant_id, start, end, data["party_size"], data["area"])
    if table is None:
        raise conflict("no_availability", "No hay mesas libres para ese horario")
    row = {
        "restaurant_id": restaurant_id,
        "table_id": table["id"],
        "guest_name": data["guest_name"],
        "email": data.get("email"),
        "phone": data.get("phone"),
        "party_size": data["party_size"],
        "starts_at": iso(start),
        "ends_at": iso(end),
        "area": table["area"],
        "status": "confirmed",
        "notes": data.get("notes"),
    }
    try:
        created = db.table("reservations").insert(row).execute().data[0]
    except APIError as exc:
        if exc.code == EXCLUSION_VIOLATION:
            raise conflict(
                "no_availability", "Esa mesa se acaba de reservar; intenta otra hora"
            ) from exc
        raise
    return {**created, "table_number": table["number"]}


def availability(db: Client, restaurant_id: str, day: date, party: int, minutes: int) -> list[Row]:
    info = restaurant_info(db, restaurant_id)
    now = datetime.now(UTC)
    slots = []
    for local in candidate_slots(info["opening_hours"] or {}, day, minutes):
        start = localize(info, local)
        if start <= now:
            continue
        end = start + timedelta(minutes=minutes)
        free = {
            area: find_table(db, restaurant_id, start, end, party, area) is not None
            for area in ("indoor", "terrace")
        }
        slots.append({"time": local.strftime("%H:%M"), **free})
    return slots


def _with_numbers(db: Client, rows: list[Row]) -> list[Row]:
    ids = list({r["table_id"] for r in rows if r["table_id"]})
    tables = (
        db.table("dining_tables").select("id, number").in_("id", ids).execute().data if ids else []
    )
    numbers = {t["id"]: t["number"] for t in tables}
    return [{**r, "table_number": numbers.get(r["table_id"])} for r in rows]


def list_for_day(db: Client, restaurant_id: str, day: date) -> list[Row]:
    return list_between(db, restaurant_id, Period(day, day))


def list_between(db: Client, restaurant_id: str, period: Period) -> list[Row]:
    since, until = period.bounds(restaurant_info(db, restaurant_id)["timezone"])
    rows = (
        db.table("reservations")
        .select(COLUMNS)
        .eq("restaurant_id", restaurant_id)
        .gte("starts_at", since)
        .lt("starts_at", until)
        .order("starts_at")
        .execute()
        .data
    )
    return _with_numbers(db, rows)


def change_status(db: Client, restaurant_id: str, reservation_id: str, status: str) -> Row:
    rows = (
        db.table("reservations")
        .update({"status": status})
        .eq("id", reservation_id)
        .eq("restaurant_id", restaurant_id)
        .neq("status", "cancelled")
        .execute()
        .data
    )
    if not rows:
        raise not_found("Reserva no encontrada o ya cancelada")
    return _with_numbers(db, rows)[0]
