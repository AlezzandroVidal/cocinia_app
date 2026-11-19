from datetime import UTC, datetime
from typing import Any

from supabase import Client

from app.core.errors import not_found
from app.modules.knowledge.service import add_document

Row = dict[str, Any]
MAX_QUESTION = 500


def _last_user_message(db: Client, conversation_id: str) -> str | None:
    rows = (
        db.table("messages")
        .select("content")
        .eq("conversation_id", conversation_id)
        .eq("role", "user")
        .order("id", desc=True)
        .limit(1)
        .execute()
        .data
    )
    return rows[0]["content"] if rows else None


def record(db: Client, restaurant_id: str, conversation_id: str | None, query: str) -> None:
    # Se guarda la pregunta del comensal, más útil para el admin que la consulta del modelo
    asked = (conversation_id and _last_user_message(db, conversation_id)) or query
    question = asked.strip()[:MAX_QUESTION]
    open_rows = db.table("unanswered_questions").select("id").eq("restaurant_id", restaurant_id)
    if open_rows.eq("status", "open").eq("question", question).limit(1).execute().data:
        return
    row = {"restaurant_id": restaurant_id, "conversation_id": conversation_id, "question": question}
    db.table("unanswered_questions").insert(row).execute()


def list_questions(db: Client, restaurant_id: str, status: str) -> list[Row]:
    return (
        db.table("unanswered_questions")
        .select("id, question, status, created_at, conversation_id")
        .eq("restaurant_id", restaurant_id)
        .eq("status", status)
        .order("created_at", desc=True)
        .limit(100)
        .execute()
        .data
    )


def _resolve(db: Client, restaurant_id: str, question_id: str, status: str) -> Row:
    rows = (
        db.table("unanswered_questions")
        .update({"status": status, "resolved_at": datetime.now(UTC).isoformat()})
        .eq("id", question_id)
        .eq("restaurant_id", restaurant_id)
        .eq("status", "open")
        .execute()
        .data
    )
    if not rows:
        raise not_found("Pregunta no encontrada o ya atendida")
    return rows[0]


def answer(db: Client, restaurant_id: str, question_id: str, text: str) -> int:
    question = _resolve(db, restaurant_id, question_id, "answered")
    return add_document(db, restaurant_id, "faq", question["question"], text)


def dismiss(db: Client, restaurant_id: str, question_id: str) -> None:
    _resolve(db, restaurant_id, question_id, "dismissed")
