from types import SimpleNamespace
from unittest.mock import MagicMock

from app.agent.runner import FALLBACK_REPLY, run_agent
from app.agent.tools import build_registry
from app.agent.tools.base import ToolContext


class FakeMessage:
    def __init__(self, content=None, tool_calls=None):
        self.content = content
        self.tool_calls = tool_calls

    def model_dump(self, **_):
        return {"role": "assistant", "content": self.content}


def completion(message: FakeMessage):
    return SimpleNamespace(choices=[SimpleNamespace(message=message)])


class ScriptedLLM:
    def __init__(self, *messages: FakeMessage):
        self._messages = list(messages)

    async def chat(self, messages, tools=None):
        return completion(self._messages.pop(0))


def ctx(role="customer"):
    return ToolContext(db=MagicMock(), restaurant_id="r1", role=role, table_id=None)


def tool_call(name: str, args: str = "{}"):
    return SimpleNamespace(id="c1", function=SimpleNamespace(name=name, arguments=args))


async def test_plain_reply_without_tools():
    llm = ScriptedLLM(FakeMessage(content="¡Hola!"))
    result = await run_agent(llm, build_registry(), ctx(), [], "hola")
    assert result.reply == "¡Hola!"
    assert result.actions == []


async def test_tool_call_then_reply_records_action():
    llm = ScriptedLLM(
        FakeMessage(tool_calls=[tool_call("call_waiter")]),
        FakeMessage(content="Listo"),
    )
    result = await run_agent(llm, build_registry(), ctx(), [], "llama al mozo")
    assert result.reply == "Listo"
    assert result.actions == [{"tool": "call_waiter", "ok": False}]


async def test_endless_tool_loop_stops_with_fallback():
    llm = ScriptedLLM(*[FakeMessage(tool_calls=[tool_call("call_waiter")]) for _ in range(10)])
    result = await run_agent(llm, build_registry(), ctx(), [], "x")
    assert result.reply == FALLBACK_REPLY
