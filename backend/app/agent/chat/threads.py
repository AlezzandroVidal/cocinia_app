"""Hilos del chat: lista, títulos, ocultar y rehacer desde un mensaje editado."""

from datetime import UTC, datetime
from typing import Any

from supabase import Client

from app.agent.chat.conversations import owned
from app.agent.tools.context import ToolContext
from app.core.errors import DomainError, not_found

Row = dict[str, Any]
TITLE_CHARS = 60
LIST_LIMIT = 50


def _now() -> str:
    return datetime.now(UTC).isoformat()


def _visible(db: Client, ctx: ToolContext):
    query = (
        db.table("conversations")
        .select("id, title, created_at")
        .eq("restaurant_id", ctx.restaurant_id)
        .is_("hidden_at", "null")
    )
    # El cliente solo ve los chats de su visita: el siguiente comensal empieza de cero
    if ctx.role == "customer":
        return query.eq("session_id", ctx.session_id)
    return query.eq("user_id", ctx.user_id)


def _require(db: Client, ctx: ToolContext, conversation_id: str) -> None:
    if not owned(db, ctx, conversation_id):
        raise not_found("Conversación no encontrada")


def list_threads(db: Client, ctx: ToolContext) -> list[Row]:
    """Hilos visibles para quien pregunta, del más reciente al más antiguo."""
    rows = _visible(db, ctx).order("created_at", desc=True).limit(LIST_LIMIT).execute().data
    if not rows:
        return []
    messages = (
        db.table("messages")
        .select("conversation_id, role, content, created_at")
        .in_("conversation_id", [r["id"] for r in rows])
        .in_("role", ["user", "assistant"])
        .is_("superseded_at", "null")
        .order("id")
        .execute()
        .data
    )
    first: dict[str, str] = {}
    last: dict[str, str] = {}
    for m in messages:
        if m["role"] == "user":
            first.setdefault(m["conversation_id"], m["content"])
        last[m["conversation_id"]] = m["created_at"]
    threads = [
        {
            "id": r["id"],
            "title": r["title"] or first.get(r["id"], "")[:TITLE_CHARS] or "Chat nuevo",
            "updated_at": last.get(r["id"], r["created_at"]),
        }
        for r in rows
        if r["id"] in last
    ]
    return sorted(threads, key=lambda t: t["updated_at"], reverse=True)


def thread_messages(db: Client, ctx: ToolContext, conversation_id: str) -> list[Row]:
    """Mensajes de un hilo para mostrar en pantalla."""
    _require(db, ctx, conversation_id)
    rows = (
        db.table("messages")
        .select("id, role, content, attachments, rating, created_at")
        .eq("conversation_id", conversation_id)
        .in_("role", ["user", "assistant"])
        .is_("superseded_at", "null")
        .order("id")
        .execute()
        .data
    )
    return [
        {**r, "attachments": [{"name": a["name"], "kind": a["kind"]} for a in r["attachments"]]}
        for r in rows
    ]


def rename(db: Client, ctx: ToolContext, conversation_id: str, title: str) -> None:
    """Cambia el título de un hilo."""
    _require(db, ctx, conversation_id)
    db.table("conversations").update({"title": title}).eq("id", conversation_id).execute()


def hide(db: Client, ctx: ToolContext, conversation_id: str) -> None:
    """Oculta un hilo sin borrarlo."""
    _require(db, ctx, conversation_id)
    db.table("conversations").update({"hidden_at": _now()}).eq("id", conversation_id).execute()


def supersede_from(
    db: Client, ctx: ToolContext, conversation_id: str, message_id: int
) -> list[Row]:
    """Al editar un mensaje, él y lo posterior dejan de contar; devuelve sus adjuntos."""
    _require(db, ctx, conversation_id)
    rows = (
        db.table("messages")
        .select("id, attachments")
        .eq("id", message_id)
        .eq("conversation_id", conversation_id)
        .eq("role", "user")
        .execute()
        .data
    )
    if not rows:
        raise DomainError("not_editable", "Solo puedes editar tus propios mensajes", 404)
    (
        db.table("messages")
        .update({"superseded_at": _now()})
        .eq("conversation_id", conversation_id)
        .gte("id", message_id)
        .is_("superseded_at", "null")
        .execute()
    )
    return rows[0]["attachments"] or []
