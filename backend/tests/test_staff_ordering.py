import json

from app.agent.core.prompts import system_prompt
from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from app.modules.orders import service as orders
from tests.fakes.data import CHICHA, LOMO, RESTAURANT, SESSION, TABLE, demo_db

registry = build_registry()
CUSTOMER_ONLY = {"add_order_item", "remove_order_item", "set_order_note", "get_order",
                 "confirm_order", "get_bill", "estimate_wait", "call_waiter"}  # fmt: skip


def ctx(db, role):
    table = (TABLE, SESSION) if role == "customer" else (None, None)
    return ToolContext(db=db, restaurant_id=RESTAURANT, role=role, table_id=table[0],
                       session_id=table[1], user_id=f"u-{role}")  # fmt: skip


async def run(db, role, name, args=None):
    return await registry.run(ctx(db, role), name, json.dumps(args or {}))


def tools_of(role):
    return {s["function"]["name"] for s in registry.schemas(role)}


async def test_waiter_takes_an_order_and_only_proposes_sending_it():
    db = demo_db()
    closed = {"closed_at": "2026-01-01T00:00:00+00:00"}
    db.table("table_sessions").update(closed).eq("id", SESSION).execute()
    lines = [{"menu_item_id": LOMO, "quantity": 2, "notes": "sin cebolla"}]
    result = await run(db, "waiter", "take_order",
                       {"table_number": 4, "lines": lines, "note": "Todo junto"})  # fmt: skip
    assert result["needs_confirmation"] is True
    assert result["ui"]["data"]["path"] == f"/orders/{result['order']['order_id']}/confirm"
    assert result["order"]["lines"] == ["2 × Lomo saltado (sin cebolla)"]
    assert result["order"]["note"] == "Todo junto"
    assert [o["status"] for o in db.rows("orders")] == ["draft"]
    reopened = [s for s in db.rows("table_sessions") if s["closed_at"] is None]
    assert reopened[0]["opened_by"] == "u-waiter"


async def test_take_order_rejects_unknown_table():
    lines = [{"menu_item_id": CHICHA}]
    result = await run(demo_db(), "waiter", "take_order", {"table_number": 99, "lines": lines})
    assert result == {"error": "not_found"}


async def test_trace_shows_each_step_to_staff_and_customer():
    db = demo_db()
    await run(db, "customer", "add_order_item", {"menu_item_id": CHICHA})
    draft = db.rows("orders")[0]
    orders.confirm(db, RESTAURANT, draft["id"], None)
    db.table("orders").update({"preparing_at": draft["created_at"]}).eq("id", draft["id"]).execute()
    trace = await run(db, "kitchen", "order_trace", {"table_number": 4})
    steps = trace["orders"][0]["steps"]
    assert [s["step"] for s in steps] == ["pedido", "en preparación"]
    assert steps[1]["minutes_after_order"] == 0
    mine = await run(db, "customer", "get_order")
    assert mine["sent"][0]["steps"] == steps


def test_admin_has_every_tool_except_the_customer_ones():
    every = {name for role in ("customer", "waiter", "kitchen", "admin") for name in tools_of(role)}
    assert tools_of("admin") == every - CUSTOMER_ONLY
    assert "take_order" in tools_of("waiter") and "take_order" not in tools_of("kitchen")
    assert "metrics_chart" not in tools_of("waiter") | tools_of("customer")


def test_prompt_uses_the_staff_first_name():
    assert "Hablas con Rosa" in system_prompt("waiter", name="Rosa Quispe")
    assert "Hablas con" not in system_prompt("customer")
