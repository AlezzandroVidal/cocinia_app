"""RAG · Pasos 1 + 2 juntos · Mantiene la carta al día en la base vectorial.

Lo llaman los endpoints que cambian la carta, en segundo plano, para que el agente
vea el cambio sin un reindexado manual."""

from supabase import Client

from app.agent.llm.client import LLMClient
from app.agent.rag.step1_chunk_menu import rebuild_menu_chunks, refresh_menu_item
from app.agent.rag.step2_embed_chunks import embed_if_possible
from app.db.client import run_db


async def reindex_menu_item(db: Client, llm: LLMClient, restaurant_id: str, item_id: str) -> None:
    """Un plato creado, editado o borrado: rehace su fragmento y lo vectoriza."""
    await run_db(lambda: refresh_menu_item(db, restaurant_id, item_id))
    await embed_if_possible(db, llm, restaurant_id)


async def reindex_menu(db: Client, llm: LLMClient, restaurant_id: str) -> int:
    """Cambió toda la carta o una categoría: rehace todos los fragmentos de platos."""
    count = await run_db(lambda: rebuild_menu_chunks(db, restaurant_id))
    await embed_if_possible(db, llm, restaurant_id)
    return count
