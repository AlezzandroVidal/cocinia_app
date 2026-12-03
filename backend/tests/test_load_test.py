import httpx

from app.agent.llm.client import get_llm
from app.db.client import get_db
from app.main import create_app
from scripts.load_test import _prepare_tables, run_load, summarize
from tests.fakes.data import QR, RESTAURANT, demo_db
from tests.fakes.llm import ScriptedLLM, text_step


async def test_tables_load_menu_and_chat_concurrently():
    db = demo_db()
    app = create_app()
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_llm] = lambda: ScriptedLLM(text_step("¡Hola!"))
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        samples = await run_load(client, [QR, "00000000-0000-0000-0000-000000000000"], 3, "Hola")
    assert [ok for _, ok in samples["GET /public/menu"]] == [True] * 3
    assert [ok for _, ok in samples["POST /public/session"]].count(False) == 1
    assert samples["POST /agent/chat"][0][1] is True
    table = summarize(samples)
    assert "| GET /public/menu | 3 | 0 |" in table and "| POST /public/session | 2 | 1 |" in table


def test_prepare_opens_only_missing_sessions():
    db = demo_db()
    db.rows("table_sessions")[0]["closed_at"] = "2026-11-18T23:00:00+00:00"
    qr_tokens, opened = _prepare_tables(db, "demo", 5)
    assert qr_tokens == [QR] and len(opened) == 1 and opened[0][0] == RESTAURANT
    assert _prepare_tables(db, "demo", 5)[1] == []
