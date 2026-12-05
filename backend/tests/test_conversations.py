from app.agent.chat import conversations
from app.agent.core.prompts import PROMPT_VERSION
from app.agent.rag.step3_search_chunks import relevant
from app.agent.tools.context import ToolContext
from tests.fakes.data import RESTAURANT, SESSION, TABLE, demo_db


def ctx(db, session=SESSION):
    return ToolContext(db=db, restaurant_id=RESTAURANT, role="customer",
                       table_id=TABLE, session_id=session)  # fmt: skip


def test_conversation_continues_only_in_the_same_session():
    db = demo_db()
    first = conversations.resolve(db, ctx(db), None)
    assert conversations.resolve(db, ctx(db), first) == first
    assert conversations.resolve(db, ctx(db, "otra-sesion"), first) != first


def test_history_keeps_order_and_skips_tool_messages():
    db = demo_db()
    cid = conversations.resolve(db, ctx(db), None)
    conversations.save(db, cid, "user", "hola")
    conversations.save(db, cid, "tool", "search_menu", tool_name="search_menu")
    conversations.save(db, cid, "assistant", "¡Hola!", provider="fake", latency_ms=10)
    assert conversations.history(db, cid) == [
        {"role": "user", "content": "hola"},
        {"role": "assistant", "content": "¡Hola!"},
    ]
    assert db.rows("messages")[-1]["prompt_version"] == PROMPT_VERSION


def test_rag_threshold_keeps_lexical_or_close_matches():
    rows = [
        {"lexical": True, "similarity": 0.1},
        {"lexical": False, "similarity": 0.8},
        {"lexical": False, "similarity": 0.3},
    ]
    assert relevant(rows, 0.55) == rows[:2]
