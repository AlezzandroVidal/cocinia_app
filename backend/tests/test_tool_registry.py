from unittest.mock import MagicMock

from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext


def make_ctx(role: str, table_id: str | None = None) -> ToolContext:
    return ToolContext(db=MagicMock(), restaurant_id="r1", role=role, table_id=table_id)


def names(registry, role: str) -> set[str]:
    return {s["function"]["name"] for s in registry.schemas(role)}


def test_each_role_sees_only_its_tools():
    registry = build_registry()
    assert "call_waiter" in names(registry, "customer")
    assert "create_tables" not in names(registry, "customer")
    assert "create_tables" not in names(registry, "waiter")
    assert "create_tables" in names(registry, "admin")


async def test_disallowed_role_is_rejected_at_runtime():
    result = await build_registry().run(make_ctx("customer"), "create_tables", '{"count": 3}')
    assert result == {"error": "tool_not_allowed"}


async def test_unknown_tool_is_rejected():
    result = await build_registry().run(make_ctx("admin"), "drop_database", "{}")
    assert result == {"error": "tool_not_allowed"}


async def test_invalid_arguments_return_error():
    result = await build_registry().run(make_ctx("admin"), "create_tables", '{"count": 500}')
    assert result == {"error": "invalid_arguments"}


async def test_call_waiter_requires_table():
    result = await build_registry().run(make_ctx("customer"), "call_waiter", "{}")
    assert result == {"error": "no_table"}
