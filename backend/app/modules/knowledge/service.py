"""Base de conocimiento · Guarda documentos ya fragmentados y lista o borra fragmentos."""

from typing import Any

from supabase import Client

from app.agent.rag.step1_chunk_documents import chunk_text
from app.core.errors import not_found

Row = dict[str, Any]
COLUMNS = "id, source, content, metadata, created_at"


def list_chunks(db: Client, restaurant_id: str) -> Row:
    """Fragmentos guardados del restaurante."""
    chunks = (
        db.table("knowledge_chunks")
        .select(COLUMNS)
        .eq("restaurant_id", restaurant_id)
        .order("source")
        .execute()
        .data
    )
    missing = (
        db.table("knowledge_chunks")
        .select("id")
        .eq("restaurant_id", restaurant_id)
        .is_("embedding", "null")
        .execute()
        .data
    )
    pending = {row["id"] for row in missing}
    return {
        "chunks": [{**c, "embedded": c["id"] not in pending} for c in chunks],
        "total": len(chunks),
        "embedded": len(chunks) - len(pending),
    }


def add_document(db: Client, restaurant_id: str, source: str, title: str, text: str) -> int:
    """Fragmenta y guarda un documento; devuelve cuántos fragmentos creó.

    Se guardan sin vector: el Paso 2 (rag/step2_embed_chunks.py) lo calcula después."""
    rows = [
        {
            "restaurant_id": restaurant_id,
            "source": source,
            # El título en cada fragmento le da contexto al buscador
            "content": f"{title}: {part}" if title else part,
            "metadata": {"title": title},
        }
        for part in chunk_text(text)
    ]
    if rows:
        db.table("knowledge_chunks").insert(rows).execute()
    return len(rows)


def delete_chunk(db: Client, restaurant_id: str, chunk_id: str) -> None:
    """Borra un fragmento."""
    deleted = (
        db.table("knowledge_chunks")
        .delete()
        .eq("id", chunk_id)
        .eq("restaurant_id", restaurant_id)
        .execute()
        .data
    )
    if not deleted:
        raise not_found("Fragmento no encontrado")
