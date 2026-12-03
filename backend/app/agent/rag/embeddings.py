from supabase import Client

from app.agent.llm.client import LLMClient, LLMUnavailableError

BATCH = 50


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
