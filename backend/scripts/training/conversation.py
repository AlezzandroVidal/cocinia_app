"""Arma un ejemplo de entrenamiento ejecutando las tools reales sobre datos en memoria."""

import json
from datetime import date
from typing import Any

from app.agent.core.prompts import system_prompt
from app.agent.tools.context import ToolContext
from app.agent.tools.registry import ToolRegistry
from scripts.training.data.world import World
from scripts.training.gen import SkipExampleError

Row = dict[str, Any]


class ToolFailedError(SkipExampleError):
    pass


class Conversation:
    """Arma un ejemplo con los mismos mensajes que construye app/agent/core/runner.py."""

    def __init__(
        self, registry: ToolRegistry, world: World, role: str, today: date, scenario: str
    ) -> None:
        self.registry = registry
        self.scenario = scenario
        self.ctx = ToolContext(
            db=world.db,
            restaurant_id=world.restaurant_id,
            role=role,
            table_id=world.table["id"] if role == "customer" else None,
            session_id=world.session_id if role == "customer" else None,
            user_id=None if role == "customer" else "staff-user",
        )
        self.tools = registry.schemas(role)
        self.messages: list[Row] = [{"role": "system", "content": system_prompt(role, today)}]
        self._calls = 0

    def user(self, text: str) -> None:
        self.messages.append({"role": "user", "content": text})

    def reply(self, text: str) -> None:
        self.messages.append({"role": "assistant", "content": text})

    async def call(self, name: str, allow_error: bool = False, **args: Any) -> Row:
        self._calls += 1
        call_id = f"call_{self._calls}"
        arguments = json.dumps(args, ensure_ascii=False, default=str)
        self.messages.append(
            {
                "role": "assistant",
                "content": "",
                "tool_calls": [
                    {
                        "id": call_id,
                        "type": "function",
                        "function": {"name": name, "arguments": arguments},
                    }
                ],
            }
        )
        result = await self.registry.run(self.ctx, name, arguments)
        result.pop("ui", None)
        if "error" in result and not allow_error:
            raise ToolFailedError(f"{self.scenario}: {name} → {result['error']}")
        content = json.dumps(result, ensure_ascii=False, default=str)
        self.messages.append({"role": "tool", "tool_call_id": call_id, "content": content})
        return result

    def example(self) -> Row:
        return {"scenario": self.scenario, "messages": self.messages, "tools": self.tools}
