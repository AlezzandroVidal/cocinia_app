from fastapi.testclient import TestClient

from app.agent.llm.client import get_llm
from app.core.deps import Actor, get_actor
from app.db.client import get_db
from app.main import create_app
from tests.fakes.data import RESTAURANT, demo_db
from tests.fakes.llm import ScriptedLLM

ADMIN = Actor("admin", RESTAURANT, user_id="u-admin")


def client(db):
    app = create_app()
    app.dependency_overrides[get_actor] = lambda: ADMIN
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_llm] = lambda: ScriptedLLM()
    return TestClient(app)


def test_new_dish_is_indexed_for_the_agent_in_background():
    db = demo_db()
    body = {"name": "Picarones", "price": 15, "allergens": ["gluten"], "ingredients": ["camote"]}
    response = client(db).post("/api/v1/menu/items", json=body)
    assert response.status_code == 201
    [chunk] = db.rows("knowledge_chunks")
    assert (
        "Picarones" in chunk["content"]
        and chunk["metadata"]["menu_item_id"] == response.json()["id"]
    )


def test_upload_rejects_unsupported_files():
    response = client(demo_db()).post(
        "/api/v1/knowledge/upload", files={"file": ("carta.exe", b"MZ", "application/octet-stream")}
    )
    assert response.status_code == 400 and response.json()["code"] == "unsupported_file"


def test_upload_text_file_creates_chunks():
    db = demo_db()
    response = client(db).post(
        "/api/v1/knowledge/upload",
        files={"file": ("politicas.md", b"Mascotas solo en terraza.", "text/markdown")},
        data={"source": "politicas"},
    )
    assert response.json() == {"chunks": 1, "embedded": None}
    assert db.rows("knowledge_chunks")[0]["content"] == "politicas: Mascotas solo en terraza."
