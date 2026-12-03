"""Paso 1b del RAG · Convierte cada plato de la carta en un fragmento de texto buscable."""

from typing import Any

from supabase import Client

from app.core.money import to_money

Row = dict[str, Any]
MENU_SOURCE = "menu"


def menu_chunk(item: Row, category: str) -> str:
    """Texto de un plato tal como lo verá el buscador."""
    allergens = ", ".join(item["allergens"]) or "ninguno registrado"
    price = to_money(item["price"])
    return (
        f"Plato: {item['name']} ({category or 'sin categoría'}). Precio: S/ {price}. "
        f"Descripción: {item['description']}. Ingredientes: {', '.join(item['ingredients'])}. "
        f"Alérgenos: {allergens}."
    )


def _categories(db: Client, restaurant_id: str) -> dict[str, str]:
    rows = db.table("menu_categories").select("id, name").eq("restaurant_id", restaurant_id)
    return {c["id"]: c["name"] for c in rows.execute().data}


def _chunk_row(restaurant_id: str, item: Row, category: str) -> Row:
    return {
        "restaurant_id": restaurant_id,
        "source": MENU_SOURCE,
        "content": menu_chunk(item, category),
        "metadata": {"menu_item_id": item["id"]},
    }


def rebuild_menu_chunks(db: Client, restaurant_id: str) -> int:
    """Rehace los fragmentos de toda la carta."""
    categories = _categories(db, restaurant_id)
    items = db.table("menu_items").select("*").eq("restaurant_id", restaurant_id).execute().data
    chunks = db.table("knowledge_chunks")
    chunks.delete().eq("restaurant_id", restaurant_id).eq("source", MENU_SOURCE).execute()
    rows = [_chunk_row(restaurant_id, i, categories.get(i["category_id"], "")) for i in items]
    if rows:
        db.table("knowledge_chunks").insert(rows).execute()
    return len(rows)


def refresh_menu_item(db: Client, restaurant_id: str, item_id: str) -> None:
    """Rehace el fragmento de un solo plato tras editarlo."""
    (
        db.table("knowledge_chunks")
        .delete()
        .eq("restaurant_id", restaurant_id)
        .eq("metadata->>menu_item_id", item_id)
        .execute()
    )
    items = db.table("menu_items").select("*").eq("id", item_id).eq("restaurant_id", restaurant_id)
    found = items.execute().data
    if found:
        category = _categories(db, restaurant_id).get(found[0]["category_id"], "")
        db.table("knowledge_chunks").insert(_chunk_row(restaurant_id, found[0], category)).execute()
