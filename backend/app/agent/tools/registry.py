"""Registry · Define qué es una tool y la ejecuta con seguridad.

Antes de ejecutar valida el rol y los argumentos (Pydantic): el LLM no es de confianza."""

from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any

from pydantic import BaseModel, ValidationError

from app.agent.tools.context import ToolContext
from app.core.errors import DomainError

Handler = Callable[[ToolContext, Any], Awaitable[dict[str, Any]]]


@dataclass(frozen=True)
class Tool:
    """Una capacidad del agente."""

    name: str  # nombre que usa el LLM para pedirla
    description: str  # le explica al LLM cuándo usarla
    params: type[BaseModel]  # argumentos permitidos; de aquí sale su JSON Schema
    handler: Handler  # función que hace el trabajo
    roles: frozenset[str]  # quién puede usarla
    label: str = "Consultando…"  # lo que ve el usuario mientras corre

    def schema(self) -> dict[str, Any]:
        """Definición de la tool en el formato de function calling de OpenAI."""
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.params.model_json_schema(),
            },
        }


class ToolRegistry:
    """Todas las tools por nombre: las muestra según el rol y las ejecuta."""

    def __init__(self, tools: list[Tool]) -> None:
        self._tools = {tool.name: tool for tool in tools}

    def label(self, name: str) -> str:
        """Texto que ve el usuario mientras corre la tool."""
        tool = self._tools.get(name)
        return tool.label if tool else name

    def schemas(self, role: str) -> list[dict[str, Any]]:
        """Tools que el LLM puede ver para este rol."""
        return [t.schema() for t in self._tools.values() if role in t.roles]

    async def run(self, ctx: ToolContext, name: str, raw_args: str) -> dict[str, Any]:
        """Valida y ejecuta una tool pedida por el LLM; los errores vuelven como datos."""
        # ── 1. ¿Existe y la puede usar este rol? ──────────────────────
        tool = self._tools.get(name)
        # Se vuelve a comprobar el rol: el modelo solo ve sus tools, pero no se confía en él
        if tool is None or ctx.role not in tool.roles:
            return {"error": "tool_not_allowed"}
        # ── 2. Argumentos válidos según su modelo Pydantic ────────────
        try:
            args = tool.params.model_validate_json(raw_args or "{}")
        except ValidationError:
            return {"error": "invalid_arguments"}
        # ── 3. Ejecutar; un error de negocio vuelve como dato ─────────
        try:
            return await tool.handler(ctx, args)
        except DomainError as exc:
            return {"error": exc.code}
