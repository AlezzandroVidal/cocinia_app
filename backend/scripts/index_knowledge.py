import argparse
import asyncio
from typing import Any

from supabase import Client

from app.agent.llm import LLMClient, LLMUnavailableError, build_providers
from app.core.config import get_settings
from app.core.money import to_money
from app.db.client import get_db

Row = dict[str, Any]
BATCH = 50


def menu_chunk(item: Row, category: str) -> str:
    allergens = ", ".join(item["allergens"]) or "ninguno registrado"
    price = to_money(item["price"])
    return (
        f"Plato: {item['name']} ({category or 'sin categoría'}). Precio: S/ {price}. "
        f"Descripción: {item['description']}. Ingredientes: {', '.join(item['ingredients'])}. "
        f"Alérgenos: {allergens}."
    )


def rebuild_menu_chunks(db: Client, restaurant_id: str) -> int:
    categories = {
        c["id"]: c["name"]
        for c in db.table("menu_categories")
        .select("id, name")
        .eq("restaurant_id", restaurant_id)
        .execute()
        .data
    }
    items = db.table("menu_items").select("*").eq("restaurant_id", restaurant_id).execute().data
    db.table("knowledge_chunks").delete().eq("restaurant_id", restaurant_id).eq(
        "source", "menu"
    ).execute()
    rows = [
        {
            "restaurant_id": restaurant_id,
            "source": "menu",
            "content": menu_chunk(item, categories.get(item["category_id"], "")),
            "metadata": {"menu_item_id": item["id"]},
        }
        for item in items
    ]
    if rows:
        db.table("knowledge_chunks").insert(rows).execute()
    return len(rows)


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


async def index_restaurant(db: Client, llm: LLMClient, slug: str) -> tuple[int, int]:
    restaurant_id = db.table("restaurants").select("id").eq("slug", slug).execute().data[0]["id"]
    menu = rebuild_menu_chunks(db, restaurant_id)
    return menu, await embed_missing(db, llm, restaurant_id)


def main() -> None:
    parser = argparse.ArgumentParser(description="Indexa la carta y los documentos para el RAG")
    parser.add_argument("--restaurant", default="demo")
    args = parser.parse_args()
    settings = get_settings()
    llm = LLMClient(build_providers(settings), settings)
    try:
        menu, embedded = asyncio.run(index_restaurant(get_db(), llm, args.restaurant))
    except LLMUnavailableError:
        raise SystemExit("Falta GEMINI_API_KEY en backend/.env para calcular embeddings") from None
    print(f"Chunks de la carta: {menu}. Embeddings calculados: {embedded}.")


if __name__ == "__main__":
    main()
