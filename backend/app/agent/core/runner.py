"""Corazón del agente · Bucle: pregunta → LLM → tools → LLM… → respuesta final.

Máximo MAX_STEPS vueltas para que el modelo no quede en un ciclo infinito."""

import json
from collections.abc import AsyncIterator
from time import perf_counter
from typing import Any

from openai import APIError

from app.agent.core.events import AgentEvent
from app.agent.core.prompts import system_prompt
from app.agent.core.stream import StepAccumulator
from app.agent.llm.client import LLMClient, LLMUnavailableError
from app.agent.tools.context import ToolContext
from app.agent.tools.registry import ToolRegistry

MAX_STEPS = 6
FALLBACK_REPLY = "No pude completar la solicitud. ¿Puedes reformularla?"


async def run_agent(
    llm: LLMClient,
    registry: ToolRegistry,
    ctx: ToolContext,
    history: list[dict[str, str]],
    user_message: str,
) -> AsyncIterator[AgentEvent]:
    """Ejecuta el agente y emite eventos mientras responde."""
    # ── 0. Conversación: reglas del rol + historial + pregunta nueva ──
    messages: list[dict[str, Any]] = [
        {"role": "system", "content": system_prompt(ctx.role, name=ctx.user_name)},
        *history,
        {"role": "user", "content": user_message},
    ]
    # El LLM solo ve las tools de su rol
    schemas = registry.schemas(ctx.role)

    for _ in range(MAX_STEPS):
        # ── 1. ★ AQUÍ SE LLAMA AL LLM (Gemini; si falla, el siguiente de LLM_ORDER) ★
        #    Recibe toda la conversación y responde con texto o pidiendo tools
        started = perf_counter()
        provider, stream = await llm.stream(messages, schemas)
        step = StepAccumulator()
        try:
            async for chunk in stream:
                text = step.add(chunk)
                if text:
                    yield AgentEvent("delta", {"text": text})
        except APIError as exc:
            # El proveedor puede fallar a mitad de la respuesta (Groq valida las tools así)
            raise LLMUnavailableError(str(exc)) from exc
        yield AgentEvent(
            "usage",
            {
                "provider": provider.name,
                "model": provider.model,
                "latency_ms": round((perf_counter() - started) * 1000),
                "tokens_in": step.tokens_in,
                "tokens_out": step.tokens_out,
                "failover": provider.name != getattr(llm, "primary", provider.name),
            },
        )
        # ── 2. Sin tools pedidas: respuesta final ─────────────────────
        if not step.tool_calls:
            yield AgentEvent("final", {"text": step.text or FALLBACK_REPLY})
            return

        # ── 3. Ejecutar cada tool y devolver su resultado al LLM ──────
        #    search_knowledge → fragmentos del RAG (documentos y platos)
        #    las demás tools  → datos en vivo de la base (pedidos, mesas, carta…)
        messages.append(step.assistant_message())
        for call in step.tool_calls:
            result = await registry.run(ctx, call.name, call.arguments)
            ui = result.pop("ui", None)
            yield AgentEvent(
                "tool",
                {
                    "name": call.name,
                    "label": registry.label(call.name),
                    "ok": "error" not in result,
                    "args": call.arguments,
                    "result": result,
                },
            )
            # "ui" es para la pantalla (tarjetas, botones), no para el LLM
            if ui:
                yield AgentEvent(ui["type"], ui["data"])
            # ★ AQUÍ GEMINI RECIBE LOS DATOS: en la siguiente vuelta los lee y responde ★
            content = json.dumps(result, ensure_ascii=False, default=str)
            messages.append({"role": "tool", "tool_call_id": call.id, "content": content})

    yield AgentEvent("final", {"text": FALLBACK_REPLY})
