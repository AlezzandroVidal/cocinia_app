from typing import Any

from supabase import Client

from app.agent.llm import LLMClient, LLMUnavailableError
from app.core.money import to_money

Row = dict[str, Any]
BATCH = 50
MENU_SOURCE = "menu"


def menu_chunk(item: Row, category: str) -> str:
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
    categories = _categories(db, restaurant_id)
    items = db.table("menu_items").select("*").eq("restaurant_id", restaurant_id).execute().data
    chunks = db.table("knowledge_chunks")
    chunks.delete().eq("restaurant_id", restaurant_id).eq("source", MENU_SOURCE).execute()
    rows = [_chunk_row(restaurant_id, i, categories.get(i["category_id"], "")) for i in items]
    if rows:
        db.table("knowledge_chunks").insert(rows).execute()
    return len(rows)


def refresh_menu_item(db: Client, restaurant_id: str, item_id: str) -> None:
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


async def embed_missing(db: Client, llm: LLMClient, restaurant_id: str) -> int:
    pending = (
        db.table("knowledge_chunks")
        .select("id, content")
        .eq("restaurant_id", restaurant_id)
        .is_("embedding", "null")
        .execute()
        .data
    )
    for start in range(0, len(pending), BATCH):
        batch = pending[start : start + BATCH]
        vectors = await llm.embed([row["content"] for row in batch])
        for row, vector in zip(batch, vectors, strict=True):
            db.table("knowledge_chunks").update({"embedding": vector}).eq("id", row["id"]).execute()
    return len(pending)


async def embed_if_possible(db: Client, llm: LLMClient, restaurant_id: str) -> int | None:
    # Sin clave de Gemini el RAG sigue funcionando por texto: no es un error
    try:
        return await embed_missing(db, llm, restaurant_id)
    except LLMUnavailableError:
        return None
