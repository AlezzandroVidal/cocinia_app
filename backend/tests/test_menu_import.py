import pytest
from fastapi.testclient import TestClient

from app.agent.llm.client import LLMUnavailableError, get_llm
from app.agent.vision.menu_photo import parse_menu
from app.core.deps import Actor, get_actor
from app.core.errors import DomainError
from app.db.client import get_db
from app.main import create_app
from tests.fakes.data import RESTAURANT, demo_db

READ = """Aquí está:
```json
{"items": [
  {"name": "Papa a la huancaína", "category": "Entradas", "price": "18.5",
   "allergens": ["lacteos", "picante"], "ingredients": ["papa", "queso"]},
  {"name": "", "price": 10},
  {"name": "Sin precio"},
  {"name": "Lomo saltado", "category": "Platos", "price": 42}
]}
```"""


class VisionLLM:
    def __init__(self, reply: str | None) -> None:
        self.reply = reply

    async def describe_image(self, prompt, data_url):
        if self.reply is None:
            raise LLMUnavailableError
        assert data_url.startswith("data:image/jpeg;base64,")
        return self.reply

    async def embed(self, texts):
        raise LLMUnavailableError


def client(db, reply=READ):
    app = create_app()
    app.dependency_overrides[get_actor] = lambda: Actor("admin", RESTAURANT, user_id="u-admin")
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_llm] = lambda: VisionLLM(reply)
    return TestClient(app)


def photo(kind="image/jpeg"):
    return {"file": ("carta.jpg", b"\xff\xd8 foto", kind)}


def test_parser_keeps_valid_rows_and_known_allergens_only():
    items = parse_menu(READ)
    assert [i.name for i in items] == ["Papa a la huancaína", "Lomo saltado"]
    assert items[0].allergens == ["lacteos"] and str(items[0].price) == "18.50"


def test_unreadable_photo_is_a_clear_error():
    with pytest.raises(DomainError) as exc:
        parse_menu("No veo una carta en la imagen.")
    assert exc.value.code == "unreadable_menu"


def test_preview_does_not_save_anything():
    db = demo_db()
    response = client(db).post("/api/v1/menu/import-image", files=photo())
    assert response.status_code == 200 and len(response.json()["items"]) == 2
    assert len(db.rows("menu_items")) == 3


def test_only_images_and_needs_gemini():
    assert (
        client(demo_db())
        .post("/api/v1/menu/import-image", files=photo("application/pdf"))
        .json()["code"]
        == "unsupported_file"
    )
    unavailable = client(demo_db(), reply=None).post("/api/v1/menu/import-image", files=photo())
    assert unavailable.status_code == 503 and unavailable.json()["code"] == "llm_unavailable"


def test_saving_creates_categories_skips_duplicates_and_reindexes():
    db = demo_db()
    items = [i.model_dump(mode="json") for i in parse_menu(READ)]
    response = client(db).post("/api/v1/menu/import", json={"items": items})
    assert response.json() == {"created": 1, "skipped": ["Lomo saltado"]}
    new = next(i for i in db.rows("menu_items") if i["name"] == "Papa a la huancaína")
    entradas = next(c for c in db.rows("menu_categories") if c["name"] == "Entradas")
    assert new["category_id"] == entradas["id"] and new["price"] == 18.5
    assert any("Papa a la huancaína" in c["content"] for c in db.rows("knowledge_chunks"))
