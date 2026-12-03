import pytest
from fastapi.testclient import TestClient

from app.agent.llm.client import LLMUnavailableError, get_llm
from app.agent.vision.floor_photo import parse_floor
from app.core.deps import Actor, get_actor
from app.core.errors import DomainError
from app.db.client import get_db
from app.main import create_app
from tests.fakes.data import RESTAURANT, demo_db

READ = """```json
{"tables": [
  {"x": 0.6, "y": 0.1, "width": 0.1, "height": 0.1, "shape": "round"},
  {"x": 0.1, "y": 0.12, "width": 0.08, "height": 0.1},
  {"x": 0.95, "y": 0.9, "width": 0.5, "height": 0.01},
  {"x": 2, "y": 0.5, "width": 0.1, "height": 0.1},
  {"x": 0.3}
]}
```"""


def test_tables_are_scaled_to_the_plan_clamped_and_in_reading_order():
    first, second, third = parse_floor(READ)
    assert (first.pos_x, first.pos_y, first.width, first.height) == (100, 84, 80, 70)
    assert (second.shape, second.width, second.height) == ("round", 100, 100)
    # Demasiado fina y pegada al borde: se agranda al mínimo y se mete en el plano
    assert (third.width, third.height) == (300, 40)
    assert third.pos_x == 700 and third.pos_y == 630


@pytest.mark.parametrize("reply", ["no veo nada", '{"tables": []}', '{"tables": [{"x": 5}]}'])
def test_unreadable_photos_are_reported(reply):
    with pytest.raises(DomainError) as error:
        parse_floor(reply)
    assert error.value.code == "unreadable_floor"


class VisionLLM:
    def __init__(self, reply):
        self.reply = reply

    async def describe_image(self, prompt, data_url):
        if self.reply is None:
            raise LLMUnavailableError
        assert data_url.startswith("data:image/png;base64,")
        return self.reply


def client(reply, role="admin"):
    app = create_app()
    app.dependency_overrides[get_actor] = lambda: Actor(role, RESTAURANT, user_id="u-1")
    app.dependency_overrides[get_db] = demo_db
    app.dependency_overrides[get_llm] = lambda: VisionLLM(reply)
    return TestClient(app)


def upload(api, kind="image/png"):
    return api.post("/api/v1/tables/layout-from-photo", files={"file": ("salon.png", b"img", kind)})


def test_admin_gets_proposals_without_saving_anything():
    response = upload(client(READ))
    assert response.status_code == 200 and len(response.json()["tables"]) == 3


def test_only_admin_and_photos_are_accepted():
    assert upload(client(READ, role="waiter")).status_code == 403
    assert upload(client(READ), kind="application/pdf").json()["code"] == "unsupported_file"


def test_vision_unavailable_is_a_clear_error():
    assert upload(client(None)).status_code == 503
