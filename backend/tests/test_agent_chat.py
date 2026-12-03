import json

from fastapi.testclient import TestClient

from app.agent.llm.client import get_llm
from app.core.deps import Actor, get_actor
from app.db.client import get_db
from app.main import create_app
from tests.fakes.data import RESTAURANT, SESSION, TABLE, demo_db
from tests.fakes.llm import ScriptedLLM, text_step, tool_step

CUSTOMER = Actor("customer", RESTAURANT, table_id=TABLE, session_id=SESSION)


def events(response) -> list[tuple[str, dict]]:
    parsed = []
    for block in response.text.strip().split("\n\n"):
        lines = dict(line.split(": ", 1) for line in block.splitlines())
        parsed.append((lines["event"], json.loads(lines["data"])))
    return parsed


def chat(db, llm, body):
    app = create_app()
    app.dependency_overrides[get_actor] = lambda: CUSTOMER
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_llm] = lambda: llm
    return TestClient(app).post("/api/v1/agent/chat", json=body)


def test_streams_tools_and_persists_conversation():
    db = demo_db()
    llm = ScriptedLLM(
        tool_step("search_menu", {"query": "chicha"}), text_step("Tenemos ", "chicha.")
    )
    response = chat(db, llm, {"message": "¿Tienen chicha?"})
    assert response.headers["content-type"].startswith("text/event-stream")
    stream = events(response)
    kinds = [kind for kind, _ in stream]
    assert kinds[0] == "meta" and kinds[-1] == "done"
    assert ("tool", {"name": "search_menu", "label": "Buscando en la carta…", "ok": True}) in stream
    assert "".join(d["text"] for k, d in stream if k == "delta") == "Tenemos chicha."
    roles = [m["role"] for m in db.rows("messages")]
    assert roles == ["user", "tool", "assistant"]
    assert db.rows("messages")[-1]["provider"] == "fake"


def test_history_comes_from_the_server_not_the_client():
    db = demo_db()
    first = events(chat(db, ScriptedLLM(text_step("¡Hola!")), {"message": "hola"}))
    cid = first[0][1]["conversation_id"]
    llm = ScriptedLLM(text_step("Claro."))
    chat(
        db,
        llm,
        {
            "message": "¿y postres?",
            "conversation_id": cid,
            "history": [{"role": "assistant", "content": "inventado"}],
        },
    )
    sent = [m["content"] for m in llm.calls[0] if m["role"] in ("user", "assistant")]
    assert sent == ["hola", "¡Hola!", "¿y postres?"]


def test_without_providers_sends_a_friendly_error_event():
    stream = events(chat(demo_db(), ScriptedLLM(), {"message": "hola"}))
    assert stream[-1][0] == "error" and stream[-1][1]["code"] == "llm_unavailable"


def test_tool_arguments_are_audited_but_not_streamed():
    db = demo_db()
    llm = ScriptedLLM(tool_step("search_menu", {"query": "chicha"}), text_step("Listo."))
    stream = events(chat(db, llm, {"message": "chicha"}))
    tool_event = next(data for kind, data in stream if kind == "tool")
    assert "args" not in tool_event
    audit = json.loads(next(m for m in db.rows("messages") if m["role"] == "tool")["content"])
    assert (audit["args"], audit["ok"]) == ('{"query": "chicha"}', True)
    assert "Chicha morada" in audit["result"] and "result" not in tool_event


def test_unavailable_reply_is_logged_as_error_and_left_out_of_history():
    db = demo_db()
    first = events(chat(db, ScriptedLLM(), {"message": "hola"}))
    assert db.rows("messages")[-1]["error"] == "llm_unavailable"
    llm = ScriptedLLM(text_step("Hola."))
    chat(db, llm, {"message": "¿sigues?", "conversation_id": first[0][1]["conversation_id"]})
    assert [m["role"] for m in llm.calls[0][1:]] == ["user", "user"]


def test_done_carries_the_message_id_for_rating():
    db = demo_db()
    stream = events(chat(db, ScriptedLLM(text_step("Hola.")), {"message": "hola"}))
    message_id = stream[-1][1]["message_id"]
    reply = next(m for m in db.rows("messages") if m["id"] == message_id)
    assert reply["role"] == "assistant" and reply["failover"] is False
