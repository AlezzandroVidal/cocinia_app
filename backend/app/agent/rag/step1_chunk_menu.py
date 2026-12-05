"""RAG · Paso 1 (carta) · Convierte cada plato en un fragmento de texto buscable.

Un plato = un fragmento. Se rehace cada vez que el admin edita la carta."""

from typing import Any

from supabase import Client

from app.core.money import to_money

Row = dict[str, Any]
MENU_SOURCE = "menu"


def menu_chunk(item: Row, category: str) -> str:
    """Texto de un plato tal como lo guardará el RAG."""
    allergens = ", ".join(item["allergens"]) or "ninguno registrado"
    price = to_money(item["price"])
    minutes = item.get("prep_minutes")
    prep = f" Tiempo de preparación aproximado: {minutes} minutos." if minutes else ""
    return (
        f"Plato: {item['name']} ({category or 'sin categoría'}). Precio: S/ {price}. "
        f"Descripción: {item['description']}. Ingredientes: {', '.join(item['ingredients'])}. "
        f"Alérgenos: {allergens}.{prep}"
    )


def _categories(db: Client, restaurant_id: str) -> dict[str, str]:
    """Nombre de cada categoría por su id."""
    rows = db.table("menu_categories").select("id, name").eq("restaurant_id", restaurant_id)
    return {c["id"]: c["name"] for c in rows.execute().data}


def _chunk_row(restaurant_id: str, item: Row, category: str) -> Row:
    """Fila lista para insertar en knowledge_chunks (todavía sin vector)."""
    return {
        "restaurant_id": restaurant_id,
        "source": MENU_SOURCE,
        "content": menu_chunk(item, category),
        "metadata": {"menu_item_id": item["id"]},
    }


def rebuild_menu_chunks(db: Client, restaurant_id: str) -> int:
    """Borra y rehace los fragmentos de toda la carta; devuelve cuántos creó."""
    categories = _categories(db, restaurant_id)
    items = db.table("menu_items").select("*").eq("restaurant_id", restaurant_id).execute().data
    # ── 1. Borrar los fragmentos viejos de la carta ───────────────────
    chunks = db.table("knowledge_chunks")
    chunks.delete().eq("restaurant_id", restaurant_id).eq("source", MENU_SOURCE).execute()
    # ── 2. Un fragmento nuevo por plato ───────────────────────────────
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
