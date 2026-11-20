import argparse
import random
from datetime import UTC, date, datetime, time, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from supabase import Client

from app.db.client import get_db

MARK = "reservas-demo"
SEED = 7
# Turnos separados por 2 h o más: una mesa nunca tiene dos reservas solapadas
SLOTS = [time(13, 0), time(15, 15), time(19, 0), time(21, 15)]
DURATION = timedelta(hours=2)
NAMES = [
    "Lucía Quispe", "Carlos Mendoza", "Ana Torres", "Jorge Huamán", "María Rojas",
    "Diego Salazar", "Rosa Flores", "Luis Vargas", "Carmen Díaz", "Pedro Castillo",
    "Valeria Ríos", "Miguel Chávez", "Sofía Paredes", "Andrés Gutiérrez", "Elena Ramos",
]  # fmt: skip
NOTES = [None, None, None, "Cumpleaños", "Silla para bebé", "Aniversario", "Alergia al maní"]


def _status(day: date, today: date, rng: random.Random) -> str:
    if day < today:
        return rng.choices(["seated", "cancelled"], weights=[5, 1])[0]
    return rng.choices(["confirmed", "pending", "cancelled"], weights=[5, 3, 1])[0]


def build_reservations(
    tables: list[dict[str, Any]],
    zone: ZoneInfo,
    today: date,
    past: int,
    ahead: int,
    rng: random.Random,
) -> list[dict[str, Any]]:
    rows = []
    for offset in range(-past, ahead + 1):
        day = today + timedelta(days=offset)
        if day.weekday() == 0:  # lunes cerrado
            continue
        for slot in SLOTS:
            count = rng.randint(0, 2 if day.weekday() < 4 else 3)
            for table in rng.sample(tables, k=min(count, len(tables))):
                start = datetime.combine(day, slot, zone)
                rows.append(
                    {
                        "table_id": table["id"],
                        "guest_name": rng.choice(NAMES),
                        "party_size": rng.randint(2, table["seats"]),
                        "starts_at": start.astimezone(UTC).isoformat(),
                        "ends_at": (start + DURATION).astimezone(UTC).isoformat(),
                        "area": table["area"],
                        "status": _status(day, today, rng),
                        "notes": rng.choice(NOTES),
                    }
                )
    return rows


def write_reservations(db: Client, restaurant_id: str, rows: list[dict[str, Any]]) -> int:
    # La marca va en el correo para no pisar las notas visibles del cliente
    db.table("reservations").delete().eq("restaurant_id", restaurant_id).eq(
        "email", f"{MARK}@cocinia.test"
    ).execute()
    if rows:
        db.table("reservations").insert(
            [{**r, "restaurant_id": restaurant_id, "email": f"{MARK}@cocinia.test"} for r in rows]
        ).execute()
    return len(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera reservas de ejemplo pasadas y futuras")
    parser.add_argument("--restaurant", default="demo")
    parser.add_argument("--past", type=int, default=30)
    parser.add_argument("--ahead", type=int, default=14)
    parser.add_argument("--clear", action="store_true", help="Solo borra las reservas de ejemplo")
    args = parser.parse_args()
    db = get_db()
    info = db.table("restaurants").select("id, timezone").eq("slug", args.restaurant).execute()
    restaurant_id, zone = info.data[0]["id"], ZoneInfo(info.data[0]["timezone"])
    tables = (
        db.table("dining_tables")
        .select("id, seats, area")
        .eq("restaurant_id", restaurant_id)
        .eq("is_active", True)
        .execute()
        .data
    )
    today = datetime.now(zone).date()
    rows = (
        []
        if args.clear
        else build_reservations(tables, zone, today, args.past, args.ahead, random.Random(SEED))
    )
    print(f"Reservas de ejemplo: {write_reservations(db, restaurant_id, rows)}")


if __name__ == "__main__":
    main()
