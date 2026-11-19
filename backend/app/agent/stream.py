from dataclasses import dataclass, field
from typing import Any


@dataclass
class ToolCall:
    id: str = ""
    name: str = ""
    arguments: str = ""


@dataclass
class StepAccumulator:
    text: str = ""
    calls: dict[int, ToolCall] = field(default_factory=dict)
    tokens_in: int | None = None
    tokens_out: int | None = None

    def add(self, chunk: Any) -> str:
        usage = getattr(chunk, "usage", None)
        if usage:
            self.tokens_in, self.tokens_out = usage.prompt_tokens, usage.completion_tokens
        if not chunk.choices:
            return ""
        delta = chunk.choices[0].delta
        for part in delta.tool_calls or []:
            call = self.calls.setdefault(part.index, ToolCall())
            call.id = part.id or call.id
            if part.function:
                call.name += part.function.name or ""
                call.arguments += part.function.arguments or ""
        text = delta.content or ""
        self.text += text
        return text

    @property
    def tool_calls(self) -> list[ToolCall]:
        return [self.calls[i] for i in sorted(self.calls)]

    def assistant_message(self) -> dict[str, Any]:
        return {
            "role": "assistant",
            "content": self.text or None,
            "tool_calls": [
                {
                    "id": c.id,
                    "type": "function",
                    "function": {"name": c.name, "arguments": c.arguments or "{}"},
                }
                for c in self.tool_calls
            ],
        }
