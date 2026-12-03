import pytest

from app.agent.core.runner import FALLBACK_REPLY, MAX_STEPS, run_agent
from app.agent.llm.client import LLMUnavailableError
from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from tests.fakes.data import LOMO, RESTAURANT, SESSION, TABLE, demo_db
from tests.fakes.llm import ScriptedLLM, text_step, tool_step


def ctx(db=None):
    return ToolContext(db=db or demo_db(), restaurant_id=RESTAURANT, role="customer",
                       table_id=TABLE, session_id=SESSION)  # fmt: skip


async def collect(llm, context=None):
    return [e async for e in run_agent(llm, build_registry(), context or ctx(), [], "hola")]


async def test_streams_text_and_reports_usage():
    events = await collect(ScriptedLLM(text_step("¡Hola! ", "¿Qué te sirvo?")))
    assert [e.data["text"] for e in events if e.type == "delta"] == ["¡Hola! ", "¿Qué te sirvo?"]
    usage = next(e for e in events if e.type == "usage").data
    assert (usage["provider"], usage["tokens_in"], usage["tokens_out"]) == ("fake", 10, 5)
    assert events[-1].type == "final" and events[-1].data["text"] == "¡Hola! ¿Qué te sirvo?"


async def test_tool_call_emits_ui_events_and_feeds_result_back():
    db = demo_db()
    llm = ScriptedLLM(
        tool_step("search_menu", {"query": "lomo"}),
        tool_step("add_order_item", {"menu_item_id": LOMO, "quantity": 2}, "call-2"),
        text_step("Añadí 2 lomos."),
    )
    events = await collect(llm, ctx(db))
    types = [e.type for e in events]
    assert types.count("tool") == 2 and "items" in types and "cart" in types
    tool_message = llm.calls[1][-1]
    assert tool_message["role"] == "tool" and "Lomo saltado" in tool_message["content"]
    assert '"ui"' not in tool_message["content"]
    assert db.rows("order_items")[0]["quantity"] == 2


async def test_endless_tool_loop_stops_with_fallback():
    llm = ScriptedLLM(*[tool_step("get_order", {}) for _ in range(MAX_STEPS)])
    events = await collect(llm)
    assert events[-1].data["text"] == FALLBACK_REPLY


async def test_unavailable_llm_propagates():
    with pytest.raises(LLMUnavailableError):
        await collect(ScriptedLLM())


async def test_provider_error_mid_stream_becomes_unavailable():
    import httpx
    from openai import APIError

    from tests.fakes.llm import PROVIDER

    async def broken():
        raise APIError(
            "tool call validation failed", httpx.Request("POST", "http://llm"), body=None
        )
        yield  # pragma: no cover

    class BrokenLLM:
        async def stream(self, messages, tools=None):
            return PROVIDER, broken()

    with pytest.raises(LLMUnavailableError):
        async for _ in run_agent(BrokenLLM(), build_registry(), ctx(), [], "hola"):
            pass
