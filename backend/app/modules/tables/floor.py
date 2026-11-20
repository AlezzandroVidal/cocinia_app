from typing import Any

from supabase import Client

from app.core.errors import DomainError, conflict, not_found
from app.modules.tables.service import has_open_session, list_tables, update_row

Row = dict[str, Any]
ELEMENT_COLUMNS = "id, floor_id, kind, label, pos_x, pos_y, width, height, rotation"
TABLE_FIELDS = ("number", "seats", "shape", "area", "pos_x", "pos_y", "width", "height", "rotation")
ELEMENT_FIELDS = ("kind", "label", "pos_x", "pos_y", "width", "height", "rotation")
# Números de paso fuera del rango del editor (1–999) para reordenar sin chocar con el único
PARKING = 100_000


def _floors(db: Client, restaurant_id: str) -> list[Row]:
    query = db.table("floors").select("id, name, level").eq("restaurant_id", restaurant_id)
    floors = query.order("level").execute().data
    if floors:
        return floors
    # Un restaurante nuevo empieza con un piso: el plano nunca queda sin dónde dibujar
    first = {"restaurant_id": restaurant_id, "name": "Primer piso", "level": 0}
    created = db.table("floors").insert(first).execute().data[0]
    return [{k: created[k] for k in ("id", "name", "level")}]


def get_floor(db: Client, restaurant_id: str) -> Row:
    floors = _floors(db, restaurant_id)
    first = floors[0]["id"]
    elements = (
        db.table("floor_elements")
        .select(ELEMENT_COLUMNS)
        .eq("restaurant_id", restaurant_id)
        .order("created_at")
        .execute()
        .data
    )
    tables = [
        {**t, "floor_id": t.get("floor_id") or first}
        for t in list_tables(db, restaurant_id)
        if t["is_active"]
    ]
    elements = [{**e, "floor_id": e.get("floor_id") or first} for e in elements]
    return {"floors": floors, "tables": tables, "elements": elements}


def _check(plan: Row, current: dict[str, Row]) -> list[str]:
    keys = {f["key"] for f in plan["floors"]}
    if any(item["floor"] not in keys for item in plan["tables"] + plan["elements"]):
        raise DomainError("unknown_floor", "Hay algo en un piso que no existe", 422)
    numbers = [t["number"] for t in plan["tables"]]
    if len(set(numbers)) != len(numbers):
        raise DomainError("duplicate_number", "Hay dos mesas con el mismo número", 422)
    kept = {str(t["id"]) for t in plan["tables"] if t.get("id")}
    if kept - set(current):
        raise not_found("Mesa no encontrada")
    return [tid for tid, t in current.items() if t["is_active"] and tid not in kept]


def _save_floors(db: Client, restaurant_id: str, floors: list[Row]) -> tuple[dict[str, str], list]:
    """Crea o renombra pisos; devuelve clave → id y los pisos que ya no están."""
    existing = {f["id"] for f in _floors(db, restaurant_id)}
    ids: dict[str, str] = {}
    for floor in floors:
        fields = {"name": floor["name"], "level": floor["level"]}
        if floor["key"] in existing:
            db.table("floors").update(fields).eq("id", floor["key"]).execute()
            ids[floor["key"]] = floor["key"]
        else:
            row = {**fields, "restaurant_id": restaurant_id}
            ids[floor["key"]] = db.table("floors").insert(row).execute().data[0]["id"]
    return ids, sorted(existing - set(ids.values()))


def save_floor(db: Client, restaurant_id: str, plan: Row) -> Row:
    """Guarda el salón completo: pisos, mesas nuevas, cambiadas y quitadas, y elementos fijos."""
    current = {str(t["id"]): t for t in list_tables(db, restaurant_id)}
    removed = _check(plan, current)
    if any(has_open_session(db, tid) for tid in removed):
        raise conflict("table_in_use", "Una mesa que quitaste tiene comensales; ciérrala antes")
    floor_ids, gone = _save_floors(db, restaurant_id, plan["floors"])

    # Quien guarda un número que cambia o que otra mesa quiere pasa antes a un número de paso
    drafts = plan["tables"]
    wanted = {t["number"] for t in drafts}
    drafted = {str(t["id"]): t for t in drafts if t.get("id")}
    for offset, (tid, table) in enumerate(current.items()):
        draft = drafted.get(tid)
        moving = draft is not None and draft["number"] != table["number"]
        if moving or (draft is None and table["number"] in wanted):
            update_row(db, restaurant_id, tid, {"number": PARKING + offset})

    def fields(item: Row, names: tuple[str, ...]) -> Row:
        return {**{k: item[k] for k in names}, "floor_id": floor_ids[item["floor"]]}

    for tid in removed:
        update_row(db, restaurant_id, tid, {"is_active": False})
    for tid, draft in drafted.items():
        update_row(db, restaurant_id, tid, {**fields(draft, TABLE_FIELDS), "is_active": True})
    new = [
        {**fields(t, TABLE_FIELDS), "restaurant_id": restaurant_id}
        for t in drafts
        if not t.get("id")
    ]
    if new:
        db.table("dining_tables").insert(new).execute()

    db.table("floor_elements").delete().eq("restaurant_id", restaurant_id).execute()
    if plan["elements"]:
        rows = [
            {**fields(e, ELEMENT_FIELDS), "restaurant_id": restaurant_id} for e in plan["elements"]
        ]
        db.table("floor_elements").insert(rows).execute()
    if gone:
        db.table("floors").delete().eq("restaurant_id", restaurant_id).in_("id", gone).execute()
    return get_floor(db, restaurant_id)
