from typing import Any

from postgrest.exceptions import APIError
from supabase import Client

from app.core.errors import conflict, not_found

Row = dict[str, Any]
FOREIGN_KEY_VIOLATION = "23503"
UNIQUE_VIOLATION = "23505"
ITEM_COLUMNS = (
    "id, category_id, name, description, ingredients, allergens, price, image_url, is_available, "
    "prep_minutes"
)


def _first(rows: list[Row], detail: str) -> Row:
    if not rows:
        raise not_found(detail)
    return rows[0]


def _write(action) -> list[Row]:
    try:
        return action().execute().data
    except APIError as exc:
        if exc.code == UNIQUE_VIOLATION:
            raise conflict("duplicate_name", "Ya existe uno con ese nombre") from exc
        if exc.code == FOREIGN_KEY_VIOLATION:
            raise conflict("in_use", "Tiene pedidos asociados; márcalo como no disponible") from exc
        raise


def list_categories(db: Client, restaurant_id: str) -> list[Row]:
    query = db.table("menu_categories").select("id, name, sort_order")
    return query.eq("restaurant_id", restaurant_id).order("sort_order").execute().data


def create_category(db: Client, restaurant_id: str, data: Row) -> Row:
    row = {**data, "restaurant_id": restaurant_id}
    return _write(lambda: db.table("menu_categories").insert(row))[0]


def update_category(db: Client, restaurant_id: str, category_id: str, data: Row) -> Row:
    rows = _write(
        lambda: (
            db.table("menu_categories")
            .update(data)
            .eq("id", category_id)
            .eq("restaurant_id", restaurant_id)
        )
    )
    return _first(rows, "Categoría no encontrada")


def delete_category(db: Client, restaurant_id: str, category_id: str) -> None:
    rows = _write(
        lambda: (
            db.table("menu_categories")
            .delete()
            .eq("id", category_id)
            .eq("restaurant_id", restaurant_id)
        )
    )
    _first(rows, "Categoría no encontrada")


def list_items(db: Client, restaurant_id: str, only_available: bool = False) -> list[Row]:
    query = db.table("menu_items").select(ITEM_COLUMNS).eq("restaurant_id", restaurant_id)
    if only_available:
        query = query.eq("is_available", True)
    return query.order("name").execute().data


def get_item(db: Client, restaurant_id: str, item_id: str) -> Row:
    rows = (
        db.table("menu_items")
        .select(ITEM_COLUMNS)
        .eq("id", item_id)
        .eq("restaurant_id", restaurant_id)
        .limit(1)
        .execute()
        .data
    )
    return _first(rows, "Plato no encontrado")


def create_item(db: Client, restaurant_id: str, data: Row) -> Row:
    row = {**data, "restaurant_id": restaurant_id}
    return _write(lambda: db.table("menu_items").insert(row))[0]


def update_item(db: Client, restaurant_id: str, item_id: str, data: Row) -> Row:
    rows = _write(
        lambda: (
            db.table("menu_items").update(data).eq("id", item_id).eq("restaurant_id", restaurant_id)
        )
    )
    return _first(rows, "Plato no encontrado")


def delete_item(db: Client, restaurant_id: str, item_id: str) -> None:
    rows = _write(
        lambda: db.table("menu_items").delete().eq("id", item_id).eq("restaurant_id", restaurant_id)
    )
    _first(rows, "Plato no encontrado")


def set_availability(db: Client, restaurant_id: str, item_id: str, available: bool) -> Row:
    return update_item(db, restaurant_id, item_id, {"is_available": available})


def public_menu(db: Client, restaurant_id: str) -> list[Row]:
    categories = list_categories(db, restaurant_id)
    items = list_items(db, restaurant_id)
    grouped = [
        {**c, "items": [i for i in items if i["category_id"] == c["id"]]} for c in categories
    ]
    loose = [i for i in items if i["category_id"] is None]
    if loose:
        grouped.append({"id": None, "name": "Otros", "items": loose})
    return [g for g in grouped if g["items"]]
