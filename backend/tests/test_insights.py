import json

import pytest
from fastapi.testclient import TestClient

from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from app.core.config import get_settings
from app.core.deps import Actor, get_actor
from app.core.errors import DomainError
from app.db.client import get_db
from app.main import create_app
from app.modules.insights import history, service, unanswered
from app.modules.orders import service as orders
from tests.fakes.data import (
    CHICHA,
    OTHER_RESTAURANT,
    RESTAURANT,
    SESSION,
    TABLE,
    demo_db,
    demo_session,
)

CUSTOMER = Actor("customer", RESTAURANT, table_id=TABLE, session_id=SESSION)
ADMIN = Actor("admin", RESTAURANT, user_id="admin-1")


def client(db, actor):
    app = create_app()
    app.dependency_overrides[get_actor] = lambda: actor
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def seeded():
    db = demo_db()
    conv = (
        db.table("conversations")
        .insert(
            {
                "restaurant_id": RESTAURANT,
                "actor": "customer",
                "table_id": TABLE,
                "session_id": SESSION,
            }
        )
        .execute()
        .data[0]
    )
    audit = json.dumps({"args": "{}", "ok": False, "result": "{}"})
    db.table("messages").insert(
        [
            {"conversation_id": conv["id"], "role": "user", "content": "¿Tienen chicha?"},
            {
                "conversation_id": conv["id"],
                "role": "tool",
                "content": audit,
                "tool_name": "search_menu",
            },
            {
                "conversation_id": conv["id"],
                "role": "assistant",
                "content": "Sí.",
                "latency_ms": 900,
                "provider": "groq",
                "prompt_version": "v3",
                "rating": 1,
            },
        ]
    ).execute()
    draft = orders.add_item(db, RESTAURANT, demo_session(), CHICHA, 2, None)
    orders.confirm(db, RESTAURANT, draft["id"], SESSION, "agent")
    return db, conv["id"]


def test_summary_reports_conversion_ticket_latency_and_tools():
    db, _ = seeded()
    result = service.summary(db, RESTAURANT, 7)
    assert result["conversion"] == {"chat_sessions": 1, "sessions_with_bot_order": 1, "rate": 100.0}
    assert (
        result["tickets"][0]["source"] == "agent" and str(result["tickets"][0]["total"]) == "24.00"
    )
    assert (result["performance"]["p50_ms"], result["performance"]["thumbs_up"]) == (900, 1)
    assert result["tools"] == [{"name": "search_menu", "calls": 1, "errors": 1}]
    assert result["prompt_versions"][0]["version"] == "v3"
    assert len(result["by_day"]) == 7 and result["health"]["last_reply_failed"] is False


def test_conversation_list_and_detail_show_tools_and_bot_order():
    db, cid = seeded()
    listed = history.list_conversations(db, RESTAURANT, 7, None, 4)
    assert listed[0]["first_message"] == "¿Tienen chicha?" and listed[0]["bot_order"] is True
    assert history.list_conversations(db, RESTAURANT, 7, "waiter", None) == []
    detail = history.conversation_detail(db, RESTAURANT, cid)
    tool = next(i for i in detail["items"] if i["role"] == "tool")
    assert (tool["tool_name"], tool["ok"]) == ("search_menu", False)
    with pytest.raises(DomainError):
        history.conversation_detail(db, OTHER_RESTAURANT, cid)


@pytest.mark.anyio
async def test_empty_knowledge_search_records_the_customer_question(monkeypatch):
    db, cid = seeded()

    async def nothing(ctx, query):
        return []

    monkeypatch.setattr("app.agent.tools.knowledge_rag.retrieve", nothing)
    ctx = ToolContext(db=db, restaurant_id=RESTAURANT, role="customer", conversation_id=cid)
    for _ in range(2):
        await build_registry().run(ctx, "search_knowledge", '{"query": "mascotas"}')
    rows = db.rows("unanswered_questions")
    assert len(rows) == 1 and rows[0]["question"] == "¿Tienen chicha?"


def test_answering_a_question_creates_a_faq_once():
    db = demo_db()
    unanswered.record(db, RESTAURANT, None, "¿Aceptan mascotas?")
    question = unanswered.list_questions(db, RESTAURANT, "open")[0]
    assert unanswered.answer(db, RESTAURANT, question["id"], "Sí, en la terraza.") == 1
    chunk = db.rows("knowledge_chunks")[0]
    assert chunk["source"] == "faq" and chunk["content"].startswith("¿Aceptan mascotas?: Sí")
    with pytest.raises(DomainError):
        unanswered.dismiss(db, RESTAURANT, question["id"])


def test_rating_only_for_own_assistant_messages():
    db, _ = seeded()
    reply = next(m for m in db.rows("messages") if m["role"] == "assistant")
    api = client(db, CUSTOMER)
    assert (
        api.put(f"/api/v1/agent/messages/{reply['id']}/rating", json={"rating": -1}).status_code
        == 204
    )
    assert reply["rating"] == -1
    stranger = client(db, Actor("customer", RESTAURANT, table_id=TABLE, session_id="otra"))
    assert (
        stranger.put(f"/api/v1/agent/messages/{reply['id']}/rating", json={"rating": 1}).status_code
        == 404
    )


def test_confirm_records_agent_source_only_for_customers():
    db = demo_db()
    draft = orders.add_item(db, RESTAURANT, demo_session(), CHICHA, 1, None)
    response = client(db, CUSTOMER).post(
        f"/api/v1/orders/{draft['id']}/confirm", json={"source": "agent"}
    )
    assert response.status_code == 200 and db.rows("orders")[0]["source"] == "agent"
    draft = orders.add_item(db, RESTAURANT, demo_session(), CHICHA, 1, None)
    client(db, ADMIN).post(
        f"/api/v1/orders/{draft['id']}/confirm?table_id={TABLE}", json={"source": "agent"}
    )
    assert db.rows("orders")[1]["source"] == "staff"


def test_insights_endpoints_are_admin_only():
    db, _ = seeded()
    assert client(db, CUSTOMER).get("/api/v1/insights/summary").status_code == 403
    assert client(db, ADMIN).get("/api/v1/insights/summary?days=30").json()["conversations"] == 1


def test_model_overview_lists_providers_and_the_fine_tuned_card(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "x")
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://localhost:11434/v1")
    monkeypatch.setenv("LLM_ORDER", "groq,ollama")
    get_settings.cache_clear()
    db = seeded()
    assert client(db, CUSTOMER).get("/api/v1/insights/model").status_code == 403
    body = client(db, ADMIN).get("/api/v1/insights/model").json()
    get_settings.cache_clear()
    assert [p["name"] for p in body["providers"]] == ["groq", "ollama"]
    card = body["fine_tuned"]
    assert card["offline"]["tuned"]["tool"] > card["offline"]["base"]["tool"]
    assert card["dataset"]["own"] + card["dataset"]["external"] == card["dataset"]["train"]
    assert any(s["key"] == "allergy" for s in card["scenarios"])
