from typing import Any

from supabase import Client

from app.agent.prompts import PROMPT_VERSION
from app.agent.tools.base import ToolContext

HISTORY_LIMIT = 20


def _owned(db: Client, ctx: ToolContext, conversation_id: str) -> bool:
    query = (
        db.table("conversations")
        .select("id")
        .eq("id", conversation_id)
        .eq("restaurant_id", ctx.restaurant_id)
    )
    # Una conversación solo continúa en la misma mesa (sesión) o con el mismo usuario
    if ctx.role == "customer":
        query = query.eq("session_id", ctx.session_id)
    else:
        query = query.eq("user_id", ctx.user_id)
    return bool(query.limit(1).execute().data)


def resolve(db: Client, ctx: ToolContext, conversation_id: str | None) -> str:
    if conversation_id and _owned(db, ctx, conversation_id):
        return conversation_id
    row = {
        "restaurant_id": ctx.restaurant_id,
        "actor": ctx.role,
        "table_id": ctx.table_id,
        "session_id": ctx.session_id,
        "user_id": ctx.user_id,
    }
    return db.table("conversations").insert(row).execute().data[0]["id"]


def history(db: Client, conversation_id: str) -> list[dict[str, str]]:
    rows = (
        db.table("messages")
        .select("role, content")
        .eq("conversation_id", conversation_id)
        .in_("role", ["user", "assistant"])
        .order("id", desc=True)
        .limit(HISTORY_LIMIT)
        .execute()
        .data
    )
    return [{"role": r["role"], "content": r["content"]} for r in reversed(rows)]


def save(db: Client, conversation_id: str, role: str, content: str, **metrics: Any) -> None:
    row = {
        "conversation_id": conversation_id,
        "role": role,
        "content": content,
        "prompt_version": PROMPT_VERSION,
        **metrics,
    }
    db.table("messages").insert(row).execute()
