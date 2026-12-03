import json
from types import SimpleNamespace
from typing import Any

from app.agent.llm.client import LLMUnavailableError, Provider

PROVIDER = Provider("fake", "http://fake", "key", "fake-model")


def _chunk(content: str | None = None, tool_calls: list | None = None, usage=None):
    delta = SimpleNamespace(content=content, tool_calls=tool_calls)
    return SimpleNamespace(choices=[SimpleNamespace(delta=delta)], usage=usage)


def text_step(*parts: str) -> list:
    usage = SimpleNamespace(prompt_tokens=10, completion_tokens=5)
    return [_chunk(p) for p in parts] + [SimpleNamespace(choices=[], usage=usage)]


def tool_step(name: str, args: dict[str, Any], call_id: str = "call-1") -> list:
    raw = json.dumps(args)
    half = len(raw) // 2
    # Los argumentos llegan partidos en dos fragmentos, como en un streaming real
    first = SimpleNamespace(
        index=0, id=call_id, function=SimpleNamespace(name=name, arguments=raw[:half])
    )
    second = SimpleNamespace(
        index=0, id=None, function=SimpleNamespace(name=None, arguments=raw[half:])
    )
    return [_chunk(tool_calls=[first]), _chunk(tool_calls=[second])]


async def _iterate(chunks: list):
    for chunk in chunks:
        yield chunk


class ScriptedLLM:
    def __init__(self, *steps: list) -> None:
        self.steps = list(steps)
        self.calls: list[list[dict]] = []

    async def stream(self, messages, tools=None):
        self.calls.append([dict(m) for m in messages])
        if not self.steps:
            raise LLMUnavailableError
        return PROVIDER, _iterate(self.steps.pop(0))

    async def embed(self, texts):
        raise LLMUnavailableError
