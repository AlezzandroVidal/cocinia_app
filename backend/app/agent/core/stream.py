"""Junta los trozos del streaming del LLM en texto y llamadas a tools completas."""

from dataclasses import dataclass, field
from typing import Any


@dataclass
class ToolCall:
    id: str = ""
    name: str = ""
    arguments: str = ""
    # Gemini 3 exige recibir de vuelta su firma de razonamiento junto a cada llamada
    extra: dict[str, Any] = field(default_factory=dict)


@dataclass
class StepAccumulator:
    text: str = ""
    calls: dict[int, ToolCall] = field(default_factory=dict)
    tokens_in: int | None = None
    tokens_out: int | None = None

    def add(self, chunk: Any) -> str:
        """Suma un trozo del stream y devuelve el texto nuevo."""
        usage = getattr(chunk, "usage", None)
        if usage:
            self.tokens_in, self.tokens_out = usage.prompt_tokens, usage.completion_tokens
        if not chunk.choices:
            return ""
        delta = chunk.choices[0].delta
        for part in delta.tool_calls or []:
            call = self._call_for(part)
            call.id = part.id or call.id
            extra = (getattr(part, "model_extra", None) or {}).get("extra_content")
            if extra:
                call.extra["extra_content"] = extra
            if part.function:
                call.name += part.function.name or ""
                call.arguments += part.function.arguments or ""
        text = delta.content or ""
        self.text += text
        return text

    def _call_for(self, part: Any) -> ToolCall:
        """Llamada a tool a la que pertenece este trozo del stream."""
        key = part.index if part.index is not None else len(self.calls)
        current = self.calls.get(key)
        # Gemini manda llamadas paralelas completas con el mismo índice: un id nuevo es otra llamada
        if current and part.id and current.id and part.id != current.id:
            key = max(self.calls) + 1
        return self.calls.setdefault(key, ToolCall())

    @property
    def tool_calls(self) -> list[ToolCall]:
        """Llamadas a tools completas, en orden."""
        return [self.calls[i] for i in sorted(self.calls)]

    def assistant_message(self) -> dict[str, Any]:
        """Mensaje del asistente para devolverle al LLM en la siguiente vuelta."""
        return {
            "role": "assistant",
            "content": self.text or None,
            "tool_calls": [
                {
                    "id": c.id,
                    "type": "function",
                    "function": {"name": c.name, "arguments": c.arguments or "{}"},
                    **c.extra,
                }
                for c in self.tool_calls
            ],
        }
