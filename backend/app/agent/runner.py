import json
from dataclasses import dataclass, field
from typing import Any

from app.agent.llm import LLMClient
from app.agent.prompts import system_prompt
from app.agent.tools.base import ToolContext, ToolRegistry

MAX_STEPS = 6
FALLBACK_REPLY = "No pude completar la solicitud. ¿Puedes reformularla?"


@dataclass
class AgentResult:
    reply: str
    actions: list[dict[str, Any]] = field(default_factory=list)


async def run_agent(
    llm: LLMClient,
    registry: ToolRegistry,
    ctx: ToolContext,
    history: list[dict[str, str]],
    user_message: str,
) -> AgentResult:
    messages: list[dict[str, Any]] = [
        {"role": "system", "content": system_prompt(ctx.role)},
        *history,
        {"role": "user", "content": user_message},
    ]
    schemas = registry.schemas(ctx.role)
    actions: list[dict[str, Any]] = []

    for _ in range(MAX_STEPS):
        response = await llm.chat(messages, schemas)
        message = response.choices[0].message
        if not message.tool_calls:
            return AgentResult(message.content or FALLBACK_REPLY, actions)

        messages.append(message.model_dump(exclude_none=True))
        for call in message.tool_calls:
            result = await registry.run(ctx, call.function.name, call.function.arguments)
            actions.append({"tool": call.function.name, "ok": "error" not in result})
            messages.append(
                {"role": "tool", "tool_call_id": call.id, "content": json.dumps(result)}
            )

    return AgentResult(FALLBACK_REPLY, actions)
