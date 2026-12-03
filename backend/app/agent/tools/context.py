"""Contexto de cada tool: restaurante, rol, mesa y usuario de quien pregunta."""

from dataclasses import dataclass
from typing import Any

from supabase import Client

from app.core.errors import DomainError


@dataclass(frozen=True)
class ToolContext:
    db: Client
    restaurant_id: str
    role: str
    table_id: str | None = None
    session_id: str | None = None
    user_id: str | None = None
    llm: Any = None
    conversation_id: str | None = None

    def table_session(self) -> dict[str, str]:
        """Mesa y visita actuales; falla si no se llama desde una mesa."""
        if self.table_id is None or self.session_id is None:
            raise DomainError("no_table", "Solo disponible desde una mesa")
        return {"id": self.session_id, "table_id": self.table_id}
