import json
from datetime import date, timedelta

from fastapi.testclient import TestClient

from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from app.db.client import get_db
from app.main import create_app
from tests.fakes.data import RESTAURANT, demo_db
from tests.test_reservations_api import HOURS, tomorrow_at

registry = build_registry()


def visitor_client(db):
    app = create_app()
    app.dependency_overrides[get_db] = lambda: db
    client = TestClient(app)
    token = client.post("/api/v1/public/visit", json={"slug": "demo"}).json()["token"]
    return client, {"X-Visitor": token}


def test_visitor_sees_menu_and_books_with_phone_without_an_account():
    db = demo_db()
    db.rows("restaurants")[0]["opening_hours"] = HOURS
    client, headers = visitor_client(db)
    assert client.get("/api/v1/public/menu", headers=headers).status_code == 200
    body = {"guest_name": "Lucía", "party_size": 2, "starts_at": tomorrow_at(20),
            "phone": "+51 987 654 321"}  # fmt: skip
    created = client.post("/api/v1/reservations", json=body, headers=headers)
    assert created.status_code == 201 and created.json()["phone"] == "+51 987 654 321"
    assert db.rows("reservations")[0]["guest_name"] == "Lucía"


def test_visitor_cannot_touch_staff_or_table_endpoints():
    client, headers = visitor_client(demo_db())
    assert client.get("/api/v1/reservations?day=2026-12-10", headers=headers).status_code == 403
    assert client.get("/api/v1/orders/draft", headers=headers).status_code == 403
    upload = client.post(
        "/api/v1/agent/attachments", headers=headers, files={"file": ("a.txt", b"x")}
    )
    assert upload.status_code == 403


def test_unknown_restaurant_and_forged_tokens_are_rejected():
    client = TestClient(create_app())
    app_db = demo_db()
    client.app.dependency_overrides[get_db] = lambda: app_db
    assert client.post("/api/v1/public/visit", json={"slug": "nope"}).status_code == 404
    bad = client.get("/api/v1/public/menu", headers={"X-Visitor": "forged.token.value"})
    assert bad.status_code == 401


def test_visitor_tools_answer_and_book_but_never_order():
    visitor = {s["function"]["name"] for s in registry.schemas("visitor")}
    assert visitor == {"search_menu", "search_knowledge", "check_weather", "create_reservation",
                       "check_availability"}  # fmt: skip


async def test_availability_tool_offers_nearby_times():
    db = demo_db()
    db.rows("restaurants")[0]["opening_hours"] = HOURS
    ctx = ToolContext(db=db, restaurant_id=RESTAURANT, role="visitor", visitor_id="v-1")
    day = (date.today() + timedelta(days=2)).isoformat()
    args = {"date": day, "party_size": 2, "time": "20:00"}
    result = await registry.run(ctx, "check_availability", json.dumps(args))
    assert result["available"] is True and result["requested"]["available"] is True
    assert len(result["alternatives"]) == 3 and "20:00" not in result["alternatives"]
