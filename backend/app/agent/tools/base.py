from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any

from pydantic import BaseModel, ValidationError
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
        if self.table_id is None or self.session_id is None:
            raise DomainError("no_table", "Solo disponible desde una mesa")
        return {"id": self.session_id, "table_id": self.table_id}


Handler = Callable[[ToolContext, Any], Awaitable[dict[str, Any]]]


@dataclass(frozen=True)
class Tool:
    name: str
    description: str
    params: type[BaseModel]
    handler: Handler
    roles: frozenset[str]
    label: str = "Consultando…"

    def schema(self) -> dict[str, Any]:
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.params.model_json_schema(),
            },
        }


class ToolRegistry:
    def __init__(self, tools: list[Tool]) -> None:
        self._tools = {tool.name: tool for tool in tools}

    def label(self, name: str) -> str:
        tool = self._tools.get(name)
        return tool.label if tool else name

    def schemas(self, role: str) -> list[dict[str, Any]]:
        return [t.schema() for t in self._tools.values() if role in t.roles]

    async def run(self, ctx: ToolContext, name: str, raw_args: str) -> dict[str, Any]:
        tool = self._tools.get(name)
        # Se vuelve a comprobar el rol: el modelo solo ve sus tools, pero no se confía en él
        if tool is None or ctx.role not in tool.roles:
            return {"error": "tool_not_allowed"}
        try:
            args = tool.params.model_validate_json(raw_args or "{}")
        except ValidationError:
            return {"error": "invalid_arguments"}
        try:
            return await tool.handler(ctx, args)
        except DomainError as exc:
            return {"error": exc.code}
