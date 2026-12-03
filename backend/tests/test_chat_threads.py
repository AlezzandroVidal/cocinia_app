from fastapi.testclient import TestClient

from app.agent.llm.client import LLMUnavailableError, get_llm
from app.core.deps import Actor, get_actor
from app.db.client import get_db
from app.main import create_app
from tests.fakes.data import RESTAURANT, SESSION, TABLE, demo_db
from tests.fakes.llm import ScriptedLLM, text_step, tool_step
from tests.test_agent_chat import events

CUSTOMER = Actor("customer", RESTAURANT, table_id=TABLE, session_id=SESSION)
NEXT_GUEST = Actor("customer", RESTAURANT, table_id=TABLE, session_id="otra-sesion")
ADMIN = Actor("admin", RESTAURANT, user_id="u-admin")


class VisionLLM(ScriptedLLM):
    def __init__(self, *steps, vision=True):
        super().__init__(*steps)
        self.vision = vision

    async def describe_image(self, prompt, data_url):
        if not self.vision:
            raise LLMUnavailableError
        return "Carta: Lomo saltado S/ 42"


def api(db, actor=CUSTOMER, llm=None):
    app = create_app()
    app.dependency_overrides[get_actor] = lambda: actor
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_llm] = lambda: llm or ScriptedLLM()
    return TestClient(app)


def say(db, text, actor=CUSTOMER, reply="Ok.", **extra):
    client = api(db, actor, ScriptedLLM(text_step(reply)))
    return events(client.post("/api/v1/agent/chat", json={"message": text, **extra}))


def test_threads_list_with_title_and_reopen_messages():
    db = demo_db()
    cid = say(db, "¿Qué postres tienen?")[0][1]["conversation_id"]
    say(db, "¿Y bebidas?", conversation_id=cid)
    [thread] = api(db).get("/api/v1/agent/conversations").json()
    assert thread["id"] == cid and thread["title"] == "¿Qué postres tienen?"
    messages = api(db).get(f"/api/v1/agent/conversations/{cid}/messages").json()
    assert [m["role"] for m in messages] == ["user", "assistant", "user", "assistant"]


def test_next_guest_and_other_staff_do_not_see_the_chat():
    db = demo_db()
    cid = say(db, "hola")[0][1]["conversation_id"]
    assert api(db, NEXT_GUEST).get("/api/v1/agent/conversations").json() == []
    assert api(db, ADMIN).get(f"/api/v1/agent/conversations/{cid}/messages").status_code == 404


def test_rename_and_hide_keep_audit_rows():
    db = demo_db()
    cid = say(db, "hola")[0][1]["conversation_id"]
    client = api(db)
    assert (
        client.patch(f"/api/v1/agent/conversations/{cid}", json={"title": "Cumpleaños"}).status_code
        == 204
    )
    assert client.get("/api/v1/agent/conversations").json()[0]["title"] == "Cumpleaños"
    assert client.delete(f"/api/v1/agent/conversations/{cid}").status_code == 204
    assert client.get("/api/v1/agent/conversations").json() == []
    assert len(db.rows("messages")) == 2


def test_editing_a_message_replaces_it_and_what_followed():
    db = demo_db()
    meta = say(db, "Quiero un ceviche", reply="Anotado el ceviche.")[0][1]
    cid, first_id = meta["conversation_id"], meta["user_message_id"]
    say(
        db,
        "Mejor un lomo saltado",
        conversation_id=cid,
        edit_message_id=first_id,
        reply="Anotado el lomo.",
    )
    messages = api(db).get(f"/api/v1/agent/conversations/{cid}/messages").json()
    assert [m["content"] for m in messages] == ["Mejor un lomo saltado", "Anotado el lomo."]


def test_cannot_edit_someone_elses_message():
    db = demo_db()
    meta = say(db, "hola")[0][1]
    body = {
        "message": "x",
        "conversation_id": meta["conversation_id"],
        "edit_message_id": meta["user_message_id"],
    }
    assert api(db, NEXT_GUEST).post("/api/v1/agent/chat", json=body).status_code == 404


def test_attachments_are_read_and_reach_the_agent_as_data():
    db = demo_db()
    client = api(db, llm=VisionLLM())
    image = client.post(
        "/api/v1/agent/attachments", files={"file": ("carta.png", b"img", "image/png")}
    )
    assert image.json() == {
        "name": "carta.png",
        "kind": "image",
        "text": "Carta: Lomo saltado S/ 42",
    }
    doc = client.post(
        "/api/v1/agent/attachments",
        files={"file": ("notas.txt", "Mesa 4 cumpleaños".encode(), "text/plain")},
    )
    assert doc.json()["kind"] == "document"
    bad = client.post(
        "/api/v1/agent/attachments",
        files={"file": ("virus.exe", b"MZ", "application/octet-stream")},
    )
    assert bad.json()["code"] == "unsupported_file"
    offline = api(db, llm=VisionLLM(vision=False))
    assert (
        offline.post(
            "/api/v1/agent/attachments", files={"file": ("c.png", b"i", "image/png")}
        ).status_code
        == 503
    )

    llm = ScriptedLLM(text_step("Veo el lomo."))
    app_client = api(db, llm=llm)
    body = {"message": "¿Qué dice?", "attachments": [image.json()]}
    stream = events(app_client.post("/api/v1/agent/chat", json=body))
    assert "Carta: Lomo saltado S/ 42" in llm.calls[0][-1]["content"]
    cid = stream[0][1]["conversation_id"]
    [user, _] = app_client.get(f"/api/v1/agent/conversations/{cid}/messages").json()
    assert user["content"] == "¿Qué dice?" and user["attachments"] == [
        {"name": "carta.png", "kind": "image"}
    ]


def test_admin_can_propose_saving_an_attachment_to_knowledge():
    db = demo_db()
    llm = ScriptedLLM(
        tool_step(
            "save_to_knowledge", {"title": "Cumpleaños", "text": "Torta gratis en cumpleaños"}
        ),
        text_step("Confirma para guardarlo."),
    )
    stream = events(api(db, ADMIN, llm).post("/api/v1/agent/chat", json={"message": "guárdalo"}))
    [action] = [d for k, d in stream if k == "confirm_action"]
    assert action["path"] == "/knowledge" and action["body"]["title"] == "Cumpleaños"
    assert db.rows("knowledge_chunks") == []


def test_editing_keeps_the_original_attachments():
    db = demo_db()
    file = {"name": "carta.png", "kind": "image", "text": "Carta: Lomo saltado S/ 42"}
    meta = say(db, "¿Qué dice?", attachments=[file])[0][1]
    llm = ScriptedLLM(text_step("Dice lomo."))
    body = {
        "message": "¿Cuánto cuesta el lomo?",
        "conversation_id": meta["conversation_id"],
        "edit_message_id": meta["user_message_id"],
    }
    events(api(db, llm=llm).post("/api/v1/agent/chat", json=body))
    assert "Carta: Lomo saltado S/ 42" in llm.calls[0][-1]["content"]
