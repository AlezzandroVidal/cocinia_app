import argparse
import asyncio

from supabase import Client

from app.agent.llm.client import LLMClient, LLMUnavailableError, get_llm
from app.agent.rag.step1_chunk_menu import rebuild_menu_chunks
from app.agent.rag.step2_embed_chunks import embed_missing
from app.db.client import get_db


async def index_restaurant(db: Client, llm: LLMClient, slug: str) -> tuple[int, int]:
    restaurant_id = db.table("restaurants").select("id").eq("slug", slug).execute().data[0]["id"]
    menu = rebuild_menu_chunks(db, restaurant_id)
    return menu, await embed_missing(db, llm, restaurant_id)


def main() -> None:
    parser = argparse.ArgumentParser(description="Indexa la carta y los documentos para el RAG")
    parser.add_argument("--restaurant", default="demo")
    args = parser.parse_args()
    try:
        menu, embedded = asyncio.run(index_restaurant(get_db(), get_llm(), args.restaurant))
    except LLMUnavailableError:
        raise SystemExit("Falta GEMINI_API_KEY en backend/.env para calcular embeddings") from None
    print(f"Chunks de la carta: {menu}. Embeddings calculados: {embedded}.")


if __name__ == "__main__":
    main()
