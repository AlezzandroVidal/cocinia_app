"""RAG · Paso 3 · Busca los fragmentos más útiles para una pregunta.

pregunta → vector (Gemini) → match_knowledge_hybrid en SQL → umbral → fragmentos.
El SQL combina vectores (pgvector) y palabras (texto en español): ver *_hybrid_search.sql."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from app.agent.llm.client import LLMUnavailableError
from app.core.config import get_settings
from app.db.client import run_db

if TYPE_CHECKING:
    # Las tools importan este módulo: importarlas aquí sería circular
    from app.agent.tools.context import ToolContext

Row = dict[str, Any]


async def _question_vector(ctx: ToolContext, query: str) -> list[float] | None:
    """Vector de la pregunta, o None si Gemini no está disponible."""
    if ctx.llm is None:
        return None
    try:
        [vector] = await ctx.llm.embed([query])
    except LLMUnavailableError:
        return None
    return vector


def relevant(rows: list[Row], min_similarity: float) -> list[Row]:
    """Se queda con lo que coincide por palabras o por un vector bastante parecido."""
    # Lo poco parecido es ruido que invita al modelo a inventar
    return [r for r in rows if r["lexical"] or r["similarity"] >= min_similarity]


async def retrieve(ctx: ToolContext, query: str, k: int = 5) -> list[Row]:
    """Hasta k fragmentos relevantes para la pregunta, del restaurante de ctx."""
    # ── 1. La pregunta también se vectoriza (mismo modelo que los fragmentos) ──
    params = {
        "p_restaurant": ctx.restaurant_id,
        "p_query": query,
        "p_embedding": await _question_vector(ctx, query),
        "p_k": k,
    }
    # ── 2. ★ AQUÍ SE LEE LA BASE VECTORIAL (tabla knowledge_chunks) ★
    #    Búsqueda híbrida en Supabase: vector + texto, fusionados con RRF.
    #    El SQL está en supabase/migrations/*_hybrid_search.sql
    rows = await run_db(lambda: ctx.db.rpc("match_knowledge_hybrid", params).execute().data)
    # ── 3. Umbral: descarta lo poco parecido (RAG_MIN_SIMILARITY) ──
    return [
        {"source": r["source"], "content": r["content"], "similarity": round(r["similarity"], 3)}
        for r in relevant(rows, get_settings().rag_min_similarity)
    ]
