from typing import Any
from uuid import uuid4

from supabase import Client

from app.core.errors import conflict, not_found

Row = dict[str, Any]
COLUMNS = "id, number, seats, qr_token, is_active, pos_x, pos_y, width, height, shape"
GRID_COLUMNS = 6
GRID_STEP = 150
GRID_MARGIN = 40


def list_tables(db: Client, restaurant_id: str) -> list[Row]:
    return (
        db.table("dining_tables")
        .select(COLUMNS)
        .eq("restaurant_id", restaurant_id)
        .order("number")
        .execute()
        .data
    )


def get_table(db: Client, restaurant_id: str, table_id: str) -> Row:
    rows = (
        db.table("dining_tables")
        .select(COLUMNS)
        .eq("id", table_id)
        .eq("restaurant_id", restaurant_id)
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise not_found("Mesa no encontrada")
    return rows[0]


def _grid_slot(number: int) -> Row:
    # Las mesas nuevas no aparecen apiladas: se reparten en una cuadrícula del plano
    index = number - 1
    return {
        "pos_x": GRID_MARGIN + (index % GRID_COLUMNS) * GRID_STEP,
        "pos_y": GRID_MARGIN + (index // GRID_COLUMNS) * GRID_STEP,
    }


def create_tables(db: Client, restaurant_id: str, count: int, seats: int) -> list[Row]:
    last = (
        db.table("dining_tables")
        .select("number")
        .eq("restaurant_id", restaurant_id)
        .order("number", desc=True)
        .limit(1)
        .execute()
        .data
    )
    start = (last[0]["number"] if last else 0) + 1
    rows = [
        {
            "restaurant_id": restaurant_id,
            "number": start + i,
            "seats": seats,
            **_grid_slot(start + i),
        }
        for i in range(count)
    ]
    return db.table("dining_tables").insert(rows).execute().data


def _update(db: Client, restaurant_id: str, table_id: str, changes: Row) -> Row:
    rows = (
        db.table("dining_tables")
        .update(changes)
        .eq("id", table_id)
        .eq("restaurant_id", restaurant_id)
        .execute()
        .data
    )
    if not rows:
        raise not_found("Mesa no encontrada")
    return rows[0]


def _has_open_session(db: Client, table_id: str) -> bool:
    return bool(
        db.table("table_sessions")
        .select("id")
        .eq("table_id", table_id)
        .is_("closed_at", "null")
        .limit(1)
        .execute()
        .data
    )


def update_table(db: Client, restaurant_id: str, table_id: str, changes: Row) -> Row:
    if changes.get("is_active") is False and _has_open_session(db, table_id):
        raise conflict("table_in_use", "La mesa tiene comensales; ciérrala antes")
    return _update(db, restaurant_id, table_id, changes)


def deactivate_table(db: Client, restaurant_id: str, table_id: str) -> Row:
    # Se desactiva en lugar de borrar para conservar el historial de pedidos
    return update_table(db, restaurant_id, table_id, {"is_active": False})


def regenerate_qr(db: Client, restaurant_id: str, table_id: str) -> Row:
    return _update(db, restaurant_id, table_id, {"qr_token": str(uuid4())})


def save_layout(db: Client, restaurant_id: str, layout: list[Row]) -> list[Row]:
    for table in layout:
        changes = {k: table[k] for k in ("pos_x", "pos_y", "width", "height", "shape")}
        _update(db, restaurant_id, str(table["id"]), changes)
    return list_tables(db, restaurant_id)
