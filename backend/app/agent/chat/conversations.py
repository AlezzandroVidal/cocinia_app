"""Guarda y recupera los mensajes de una conversación (memoria del agente)."""

from typing import Any

from supabase import Client

from app.agent.chat.attachments import with_attachments
from app.agent.core.prompts import PROMPT_VERSION
from app.agent.tools.context import ToolContext
from app.core.errors import not_found

HISTORY_LIMIT = 20


def owned(db: Client, ctx: ToolContext, conversation_id: str) -> bool:
    """Indica si la conversación pertenece a quien pregunta."""
    query = (
        db.table("conversations")
        .select("id")
        .eq("id", conversation_id)
        .eq("restaurant_id", ctx.restaurant_id)
    )
    # Una conversación solo continúa en la misma mesa (sesión) o con el mismo usuario
    return bool(owner_filter(query, ctx).limit(1).execute().data)


def owner_filter(query: Any, ctx: ToolContext) -> Any:
    """Solo las conversaciones de quien pregunta: su mesa, su visita anónima o su usuario."""
    if ctx.role == "customer":
        return query.eq("session_id", ctx.session_id)
    if ctx.role == "visitor":
        return query.eq("visitor_id", ctx.visitor_id)
    return query.eq("user_id", ctx.user_id)


def resolve(db: Client, ctx: ToolContext, conversation_id: str | None) -> str:
    """Devuelve la conversación a continuar o crea una nueva."""
    if conversation_id and owned(db, ctx, conversation_id):
        return conversation_id
    row = {
        "restaurant_id": ctx.restaurant_id,
        "actor": ctx.role,
        "table_id": ctx.table_id,
        "session_id": ctx.session_id,
        "user_id": ctx.user_id,
        "visitor_id": ctx.visitor_id,
    }
    return db.table("conversations").insert(row).execute().data[0]["id"]


def history(db: Client, conversation_id: str) -> list[dict[str, str]]:
    """Últimos mensajes de la conversación, en formato del LLM."""
    rows = (
        db.table("messages")
        .select("role, content, attachments")
        .eq("conversation_id", conversation_id)
        .in_("role", ["user", "assistant"])
        .is_("error", "null")
        .is_("superseded_at", "null")
        .order("id", desc=True)
        .limit(HISTORY_LIMIT)
        .execute()
        .data
    )
    return [
        {"role": r["role"], "content": with_attachments(r["content"], r["attachments"] or [])}
        for r in reversed(rows)
    ]


def save(db: Client, conversation_id: str, role: str, content: str, **metrics: Any) -> int:
    """Guarda un mensaje con sus métricas y devuelve su id."""
    row = {
        "conversation_id": conversation_id,
        "role": role,
        "content": content,
        "prompt_version": PROMPT_VERSION,
        **metrics,
    }
    return db.table("messages").insert(row).execute().data[0]["id"]


def rate(db: Client, ctx: ToolContext, message_id: int, rating: int | None) -> None:
    """Guarda la valoración (👍/👎) de una respuesta."""
    rows = (
        db.table("messages")
        .select("conversation_id")
        .eq("id", message_id)
        .eq("role", "assistant")
        .execute()
        .data
    )
    if not rows or not owned(db, ctx, rows[0]["conversation_id"]):
        raise not_found("Mensaje no encontrado")
    db.table("messages").update({"rating": rating}).eq("id", message_id).execute()
