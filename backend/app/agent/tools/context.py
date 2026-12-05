"""Contexto de cada tool: quién pregunta y desde dónde."""

from dataclasses import dataclass
from typing import Any

from supabase import Client

from app.core.errors import DomainError


@dataclass(frozen=True)
class ToolContext:
    """Lo arma el backend, nunca el LLM: el modelo no puede cambiar de restaurante ni de mesa."""

    db: Client
    restaurant_id: str
    role: str  # customer, waiter, kitchen o admin
    table_id: str | None = None  # solo el comensal (token QR de la mesa)
    session_id: str | None = None  # visita actual de esa mesa
    user_id: str | None = None  # solo el personal
    user_name: str | None = None  # para que el bot le hable por su nombre
    visitor_id: str | None = None  # solo el visitante anónimo de la landing
    llm: Any = None  # para vectorizar la pregunta en el RAG
    conversation_id: str | None = None

    def table_session(self) -> dict[str, str]:
        """Mesa y visita actuales; falla si no se llama desde una mesa."""
        if self.table_id is None or self.session_id is None:
            raise DomainError("no_table", "Solo disponible desde una mesa")
        return {"id": self.session_id, "table_id": self.table_id}
