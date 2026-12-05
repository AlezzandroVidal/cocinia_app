import json

from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from app.modules.orders import service as orders
from tests.fakes.auth import with_auth
from tests.fakes.data import CHICHA, RESTAURANT, SESSION, SOLD_OUT, TABLE, demo_db, demo_session

registry = build_registry()


def ctx(db, role):
    return ToolContext(db=db, restaurant_id=RESTAURANT, role=role, user_id=f"u-{role}")


async def run(db, role, name, args=None):
    return await registry.run(ctx(db, role), name, json.dumps(args or {}))


def pending_order(db):
    draft = orders.add_item(db, RESTAURANT, demo_session(), CHICHA, 1, None)
    return orders.confirm(db, RESTAURANT, draft["id"], None)


def tools_of(role):
    return {s["function"]["name"] for s in registry.schemas(role)}


def test_each_role_gets_only_its_operator_tools():
    assert {"close_table", "service_summary", "open_table"} <= tools_of("waiter")
    assert "invite_staff" not in tools_of("waiter") and "close_table" not in tools_of("kitchen")
    assert {"update_order_status", "list_active_orders"} <= tools_of("kitchen")
    assert {"invite_staff", "deactivate_staff", "create_tables"} <= tools_of("admin")
    assert not {"list_active_orders", "close_table", "invite_staff"} & tools_of("customer")


async def test_kitchen_advances_by_table_number():
    db = demo_db()
    order = pending_order(db)
    result = await run(
        db, "kitchen", "update_order_status", {"table_number": 4, "status": "preparing"}
    )
    assert result["status"] == "preparing" and result["order_id"] == order["id"]


async def test_waiter_cannot_do_kitchen_transitions():
    db = demo_db()
    pending_order(db)
    result = await run(
        db, "waiter", "update_order_status", {"table_number": 4, "status": "preparing"}
    )
    assert result == {"error": "invalid_transition"}


async def test_cancel_and_close_are_only_proposed():
    db = demo_db()
    order = pending_order(db)
    cancel = await run(
        db, "waiter", "update_order_status", {"table_number": 4, "status": "cancelled"}
    )
    assert cancel["ui"]["type"] == "confirm_action"
    assert cancel["ui"]["data"]["path"] == f"/orders/{order['id']}/status"
    close = await run(db, "waiter", "close_table", {"table_number": 4})
    assert close["ui"]["data"] == {
        "title": "Cobrar y cerrar la mesa 4",
        "description": "Se cierra la cuenta; los siguientes comensales empiezan de cero.",
        "method": "POST",
        "path": f"/sessions/{SESSION}/close",
        "body": None,
    }
    assert db.rows("orders")[0]["status"] == "pending"
    assert db.rows("table_sessions")[0]["closed_at"] is None


async def test_summary_flags_tables_waiting_too_long_and_calls():
    db = demo_db()
    pending_order(db)
    db.rows("orders")[0]["created_at"] = "2026-01-01T12:00:00+00:00"
    db.table("waiter_calls").insert(
        {"restaurant_id": RESTAURANT, "table_id": TABLE, "session_id": SESSION, "kind": "bill"}
    ).execute()
    summary = await run(db, "waiter", "service_summary")
    assert summary["waiting_too_long"][0]["table"] == 4
    assert summary["calls"][0]["kind"] == "bill"
    assert (await run(db, "waiter", "resolve_call", {"table_number": 4})) == {"resolved": 1}


async def test_open_table_and_unknown_table():
    db = demo_db()
    db.rows("table_sessions").clear()
    assert await run(db, "waiter", "open_table", {"table_number": 4}) == {"ok": True, "table": 4}
    assert await run(db, "waiter", "open_table", {"table_number": 99}) == {"error": "not_found"}


async def test_staff_finds_sold_out_dishes_but_customers_never_do():
    db = demo_db()
    waiter = await run(
        db, "waiter", "search_menu", {"query": "trucha", "include_unavailable": True}
    )
    assert waiter["items"][0]["id"] == SOLD_OUT and waiter["items"][0]["available"] is False
    customer_ctx = ToolContext(
        db=db, restaurant_id=RESTAURANT, role="customer", table_id=TABLE, session_id=SESSION
    )
    customer = await registry.run(
        customer_ctx, "search_menu", '{"query": "trucha", "include_unavailable": true}'
    )
    assert customer["items"] == []


async def test_inviting_staff_never_creates_the_account_from_the_model():
    db = with_auth(demo_db())
    result = await run(
        db,
        "admin",
        "invite_staff",
        {"email": "ana@cocinia.pe", "full_name": "Ana", "role": "waiter"},
    )
    assert result["ui"]["data"]["path"] == "/staff" and db.auth.admin.users == []
    assert "temporary_password" not in json.dumps(result)


async def test_kitchen_sees_dish_and_order_notes():
    db = demo_db()
    orders.add_item(db, RESTAURANT, demo_session(), CHICHA, 1, "sin hielo")
    draft = orders.set_draft_notes(db, RESTAURANT, demo_session(), "Todo junto")
    orders.confirm(db, RESTAURANT, draft["id"], None)
    [order] = (await run(db, "kitchen", "list_active_orders"))["orders"]
    assert order["lines"] == ["1 × Chicha morada (sin hielo)"] and order["note"] == "Todo junto"


async def test_history_includes_served_orders_by_table():
    db = demo_db()
    order = pending_order(db)
    for status in ("preparing", "ready", "served"):
        orders.change_status(db, RESTAURANT, order["id"], status, "admin")
    assert (await run(db, "waiter", "list_active_orders"))["orders"] == []
    history = await run(db, "waiter", "order_history", {"table_number": 4})
    assert history["total"] == 1 and history["orders"][0]["status"] == "served"
    assert "order_history" not in tools_of("customer")
