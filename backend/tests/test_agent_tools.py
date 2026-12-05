import json

from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from tests.fakes.data import CHICHA, LOMO, RESTAURANT, SESSION, SOLD_OUT, TABLE, demo_db

registry = build_registry()


def ctx(db, role="customer"):
    table = (TABLE, SESSION) if role == "customer" else (None, None)
    return ToolContext(db=db, restaurant_id=RESTAURANT, role=role, table_id=table[0],
                       session_id=table[1], user_id="u-1")  # fmt: skip


async def run(db, name, args, role="customer"):
    return await registry.run(ctx(db, role), name, json.dumps(args))


async def test_search_menu_excludes_allergens_and_sold_out():
    result = await run(demo_db(), "search_menu", {"exclude_allergens": ["soya"]})
    names = [i["name"] for i in result["items"]]
    assert "Lomo saltado" not in names and "Trucha" not in names
    assert "Chicha morada" in names
    assert result["ui"]["type"] == "items"


async def test_search_menu_ignores_accents_and_flags_unknown_allergens():
    result = await run(demo_db(), "search_menu", {"query": "chicha", "exclude_allergens": ["kiwi"]})
    assert [i["name"] for i in result["items"]] == ["Chicha morada"]
    assert result["unknown_allergens"] == ["kiwi"]


async def test_add_item_uses_table_session_and_refreshes_cart():
    db = demo_db()
    result = await run(db, "add_order_item", {"menu_item_id": LOMO, "quantity": 2})
    assert result["lines"][0]["quantity"] == 2
    assert result["ui"] == {
        "type": "cart",
        "data": {"change": "added", "name": result["lines"][0]["name"], "quantity": 2},
    }
    assert db.rows("orders")[0]["session_id"] == SESSION


async def test_sold_out_item_returns_error_to_the_model():
    assert await run(demo_db(), "add_order_item", {"menu_item_id": SOLD_OUT}) == {
        "error": "item_unavailable"
    }


async def test_order_note_is_saved_and_read_back():
    db = demo_db()
    await run(db, "add_order_item", {"menu_item_id": CHICHA})
    assert (await run(db, "set_order_note", {"note": " Es un cumpleaños "}))["note"] == (
        "Es un cumpleaños"
    )
    assert (await run(db, "get_order", {}))["draft"]["note"] == "Es un cumpleaños"


async def test_estimate_wait_covers_sent_and_draft_orders():
    db = demo_db()
    await run(db, "add_order_item", {"menu_item_id": LOMO})
    draft = db.rows("orders")[0]
    db.table("orders").update({"status": "pending"}).eq("id", draft["id"]).execute()
    await run(db, "add_order_item", {"menu_item_id": CHICHA})
    result = await run(db, "estimate_wait", {})
    assert result["sent"][0]["dishes"] == ["1 × Lomo saltado"]
    assert result["sent"][0]["remaining_max"] >= result["sent"][0]["remaining_min"] >= 1
    assert result["if_sent_now"]["dishes"] == ["1 × Chicha morada"]
    assert result["kitchen_load"] == "baja"


async def test_price_quote_is_exact_and_splits_between_people():
    lines = [{"menu_item_id": LOMO, "quantity": 2}, {"menu_item_id": CHICHA, "quantity": 3}]
    quote = await run(demo_db(), "price_quote", {"lines": lines, "people": 4})
    assert quote["total"] == "120.00" and quote["per_person"] == "30.00"
    unknown = "00000000-0000-0000-0000-000000000999"
    bad = await run(demo_db(), "price_quote", {"lines": [{"menu_item_id": unknown}]})
    assert bad == {"error": "unknown_dish", "menu_item_ids": [unknown]}


async def test_customer_never_gets_restaurant_figures():
    customer_tools = {s["function"]["name"] for s in registry.schemas("customer")}
    assert {"estimate_wait", "price_quote"} <= customer_tools
    assert not {"sales_report", "order_history", "list_active_orders"} & customer_tools


async def test_confirm_order_never_sends_to_kitchen():
    db = demo_db()
    await run(db, "add_order_item", {"menu_item_id": CHICHA})
    result = await run(db, "confirm_order", {})
    assert result["needs_confirmation"] is True and result["ui"]["type"] == "confirm"
    assert db.rows("orders")[0]["status"] == "draft"


async def test_confirm_empty_order_is_an_error():
    assert await run(demo_db(), "confirm_order", {}) == {"error": "empty_order"}


async def test_remove_line_and_bill():
    db = demo_db()
    added = await run(db, "add_order_item", {"menu_item_id": CHICHA})
    removed = await run(db, "remove_order_item", {"line_id": added["lines"][0]["line_id"]})
    assert removed["lines"] == []
    assert removed["ui"]["data"] == {"change": "removed", "name": "Chicha morada", "quantity": 1}
    assert (await run(db, "get_bill", {}))["total"] == "0.00"


async def test_ordering_tools_are_customer_only():
    waiter_tools = {s["function"]["name"] for s in registry.schemas("waiter")}
    assert "search_menu" in waiter_tools and "add_order_item" not in waiter_tools
    assert await run(demo_db(), "add_order_item", {"menu_item_id": LOMO}, role="waiter") == {
        "error": "tool_not_allowed"
    }


async def test_invalid_arguments_are_rejected():
    assert await run(demo_db(), "add_order_item", {"menu_item_id": "no-uuid"}) == {
        "error": "invalid_arguments"
    }
