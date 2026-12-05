"""RAG · Paso 2 · Vectoriza los fragmentos: texto → vector de 768 números (Gemini).

Textos con significado parecido quedan como vectores cercanos; así se busca por sentido."""

from supabase import Client

from app.agent.llm.client import LLMClient, LLMUnavailableError

# Gemini acepta varios textos por llamada: menos llamadas, menos cuota
BATCH = 50


async def embed_missing(db: Client, llm: LLMClient, restaurant_id: str) -> int:
    """Calcula el vector de los fragmentos que aún no lo tienen; devuelve cuántos."""
    # ── 1. Fragmentos guardados sin vector ────────────────────────────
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
        # ── 2. Gemini convierte el lote de textos en vectores ─────────
        vectors = await llm.embed([row["content"] for row in batch])
        # ── 3. Guardar cada vector en la columna embedding (pgvector) ─
        for row, vector in zip(batch, vectors, strict=True):
            db.table("knowledge_chunks").update({"embedding": vector}).eq("id", row["id"]).execute()
    return len(pending)


async def embed_if_possible(db: Client, llm: LLMClient, restaurant_id: str) -> int | None:
    """Igual que embed_missing, pero devuelve None si no hay clave de Gemini."""
    # Sin vectores el RAG sigue buscando por texto: no es un error
    try:
        return await embed_missing(db, llm, restaurant_id)
    except LLMUnavailableError:
        return None
