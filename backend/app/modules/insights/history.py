from typing import Any

from supabase import Client

from app.core.errors import not_found
from app.modules.insights.service import conversations_since, messages_of, tool_audit, window

Row = dict[str, Any]
PAGE = 50
VIEW_FIELDS = (
    "id", "role", "content", "created_at", "tool_name", "provider", "model", "latency_ms",
    "tokens_in", "tokens_out", "prompt_version", "rating", "error", "failover",
)  # fmt: skip


def _table_numbers(db: Client, restaurant_id: str) -> dict[str, int]:
    rows = db.table("dining_tables").select("id, number").eq("restaurant_id", restaurant_id)
    return {t["id"]: t["number"] for t in rows.execute().data}


def _bot_order_sessions(db: Client, session_ids: list[str]) -> set[str]:
    if not session_ids:
        return set()
    rows = db.table("orders").select("session_id").in_("session_id", session_ids)
    return {
        o["session_id"] for o in rows.eq("source", "agent").neq("status", "draft").execute().data
    }


def _summary(conv: Row, messages: list[Row], tables: dict[str, int], ordered: set[str]) -> Row:
    answers = [m for m in messages if m["role"] == "assistant"]
    first = next((m["content"] for m in messages if m["role"] == "user"), "")
    return {
        "id": conv["id"],
        "actor": conv["actor"],
        "table_number": tables.get(conv["table_id"]),
        "created_at": conv["created_at"],
        "first_message": first[:160],
        "messages": sum(1 for m in messages if m["role"] != "tool"),
        "tools": sum(1 for m in messages if m["role"] == "tool"),
        "errors": sum(1 for m in answers if m.get("error")),
        "thumbs_up": sum(1 for m in answers if m.get("rating") == 1),
        "thumbs_down": sum(1 for m in answers if m.get("rating") == -1),
        "bot_order": conv["session_id"] in ordered,
    }


def list_conversations(
    db: Client, restaurant_id: str, days: int, actor: str | None, table_number: int | None
) -> list[Row]:
    _, _, since = window(db, restaurant_id, days)
    tables = _table_numbers(db, restaurant_id)
    convs = [
        c
        for c in conversations_since(db, restaurant_id, since)
        if (actor is None or c["actor"] == actor)
        and (table_number is None or tables.get(c["table_id"]) == table_number)
    ][:PAGE]
    by_conversation: dict[str, list[Row]] = {c["id"]: [] for c in convs}
    for message in messages_of(db, list(by_conversation)):
        by_conversation[message["conversation_id"]].append(message)
    ordered = _bot_order_sessions(db, [c["session_id"] for c in convs if c["session_id"]])
    # Se descartan conversaciones vacías (se abrió el chat sin escribir)
    return [
        _summary(c, by_conversation[c["id"]], tables, ordered)
        for c in convs
        if by_conversation[c["id"]]
    ]


def _message_view(m: Row) -> Row:
    view = {k: m.get(k) for k in VIEW_FIELDS}
    if m["role"] == "tool":
        audit = tool_audit(m)
        view |= {
            "content": "",
            "args": audit.get("args"),
            "ok": audit.get("ok"),
            "result": audit.get("result"),
        }
    return view


def conversation_detail(db: Client, restaurant_id: str, conversation_id: str) -> Row:
    rows = (
        db.table("conversations")
        .select("id, actor, table_id, session_id, created_at")
        .eq("id", conversation_id)
        .eq("restaurant_id", restaurant_id)
        .execute()
        .data
    )
    if not rows:
        raise not_found("Conversación no encontrada")
    messages = messages_of(db, [conversation_id])
    ordered = _bot_order_sessions(db, [rows[0]["session_id"]] if rows[0]["session_id"] else [])
    summary = _summary(rows[0], messages, _table_numbers(db, restaurant_id), ordered)
    return {**summary, "items": [_message_view(m) for m in messages]}
