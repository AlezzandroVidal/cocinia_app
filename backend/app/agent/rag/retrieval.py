"""Paso 3 del RAG · Busca los fragmentos más útiles para una pregunta.

Embedding de la pregunta → SQL match_knowledge_hybrid (pgvector + texto, RRF) → umbral."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from app.agent.llm.client import LLMUnavailableError
from app.core.config import get_settings
from app.db.client import run_db

if TYPE_CHECKING:
    # Las tools importan este módulo: importarlas aquí sería circular
    from app.agent.tools.context import ToolContext

Row = dict[str, Any]


def relevant(rows: list[Row], min_similarity: float) -> list[Row]:
    """Filtra los resultados que superan el umbral de similitud."""
    # Coincidencia literal o vector suficientemente cercano; lo demás es ruido que invita a inventar
    return [r for r in rows if r["lexical"] or r["similarity"] >= min_similarity]


async def _embedding(ctx: ToolContext, query: str) -> list[float] | None:
    if ctx.llm is None:
        return None
    try:
        [vector] = await ctx.llm.embed([query])
    except LLMUnavailableError:
        return None
    return vector


async def retrieve(ctx: ToolContext, query: str, k: int = 5) -> list[Row]:
    """Fragmentos relevantes para la pregunta (máximo k)."""
    # ── 1. Embedding de la pregunta + búsqueda híbrida en SQL ─────────
    params = {
        "p_restaurant": ctx.restaurant_id,
        "p_query": query,
        "p_embedding": await _embedding(ctx, query),
        "p_k": k,
    }
    rows = await run_db(lambda: ctx.db.rpc("match_knowledge_hybrid", params).execute().data)
    # ── 2. Umbral: descarta lo poco parecido ──────────────────────────
    return [
        {"source": r["source"], "content": r["content"], "similarity": round(r["similarity"], 3)}
        for r in relevant(rows, get_settings().rag_min_similarity)
    ]
