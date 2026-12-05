import pytest
from fastapi.testclient import TestClient

from app.agent.llm.client import get_llm
from app.core.deps import Actor, get_actor
from app.db.client import get_db
from app.main import create_app
from tests.fakes.auth import with_auth
from tests.fakes.data import LOMO, RESTAURANT, SESSION, TABLE, demo_db
from tests.fakes.llm import ScriptedLLM

ACTORS = {
    "admin": Actor("admin", RESTAURANT, user_id="u-admin"),
    "waiter": Actor("waiter", RESTAURANT, user_id="u-mozo"),
    "kitchen": Actor("kitchen", RESTAURANT, user_id="u-cocina"),
    "customer": Actor("customer", RESTAURANT, table_id=TABLE, session_id=SESSION),
}
ALL = set(ACTORS)
INVITE = {"email": "nuevo@cocinia.pe", "full_name": "Nuevo", "role": "kitchen"}
FLOOR = {
    "floors": [{"key": "p1", "name": "Primer piso", "level": 0}],
    "tables": [
        {"id": TABLE, "floor": "p1", "number": 4, "seats": 4, "shape": "round"}
        | {"pos_x": 10, "pos_y": 10, "width": 80, "height": 80}
    ],
}
STAFF = {"admin", "waiter", "kitchen"}
BOOKING = {"admin", "waiter", "customer"}

# (método, ruta, cuerpo, roles permitidos) según docs/07-seguridad-roles.md
MATRIX = [
    ("get", "/api/v1/tables", None, STAFF),
    ("post", "/api/v1/tables", {"count": 1}, {"admin"}),
    ("post", f"/api/v1/tables/{TABLE}/regenerate-qr", None, {"admin"}),
    ("put", "/api/v1/tables/floor", FLOOR, {"admin"}),
    ("get", "/api/v1/tables/floor", None, STAFF),
    ("get", "/api/v1/menu/items", None, STAFF),
    ("post", "/api/v1/menu/items", {"name": "X", "price": 1}, {"admin"}),
    ("patch", f"/api/v1/menu/items/{LOMO}/availability", {"available": False}, STAFF),
    ("get", "/api/v1/public/menu", None, {"customer"}),
    ("get", "/api/v1/orders", None, STAFF),
    ("post", "/api/v1/orders/draft/items", {"menu_item_id": LOMO, "table_id": TABLE},
     {"customer", "waiter", "admin"}),
    ("put", "/api/v1/orders/draft/notes", {"notes": "Todo junto", "table_id": TABLE},
     {"customer", "waiter", "admin"}),
    ("get", "/api/v1/calls", None, STAFF),
    ("post", "/api/v1/calls", {"kind": "waiter"}, {"customer"}),
    ("get", "/api/v1/sessions", None, STAFF),
    ("post", f"/api/v1/sessions/{SESSION}/close", None, {"admin", "waiter"}),
    ("get", f"/api/v1/sessions/{SESSION}/bill", None, STAFF),
    ("get", "/api/v1/public/bill", None, {"customer"}),
    ("get", "/api/v1/public/restaurant", None, {"customer"}),
    ("get", "/api/v1/knowledge", None, {"admin"}),
    ("get", "/api/v1/reservations?day=2026-11-20", None, STAFF),
    ("get", "/api/v1/reservations/availability?day=2099-01-02&party_size=2", None, BOOKING),
    ("get", "/api/v1/reports/sales?days=7", None, {"admin"}),
    ("get", "/api/v1/staff", None, {"admin"}),
    ("post", "/api/v1/staff", INVITE, {"admin"}),
    ("post", "/api/v1/knowledge", {"text": "Aceptamos Yape"}, {"admin"}),
    ("post", "/api/v1/knowledge/reindex", None, {"admin"}),
    ("get", "/api/v1/orders/mine", None, {"customer"}),
]  # fmt: skip


def client_as(role: str) -> TestClient:
    app = create_app()
    db = with_auth(demo_db())
    app.dependency_overrides[get_llm] = lambda: ScriptedLLM()
    app.dependency_overrides[get_actor] = lambda: ACTORS[role]
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


CASES = [(m, p, b, role, role in allowed) for m, p, b, allowed in MATRIX for role in ALL]


@pytest.mark.parametrize(("method", "path", "body", "role", "allowed"), CASES)
def test_role_matrix(method, path, body, role, allowed):
    response = client_as(role).request(method, path, json=body)
    if allowed:
        assert response.status_code < 400, response.json()
    else:
        assert response.status_code == 403
        assert response.json()["code"] == "forbidden"


def test_invalid_body_uses_uniform_error():
    response = client_as("admin").post("/api/v1/tables", json={"count": 500})
    assert response.status_code == 422
    assert response.json()["code"] == "invalid_arguments"


def test_domain_error_is_mapped():
    response = client_as("kitchen").patch(
        f"/api/v1/orders/{TABLE}/status", json={"status": "ready"}
    )
    assert response.status_code == 404
    assert response.json()["code"] == "not_found"


def test_request_id_is_returned():
    response = client_as("admin").get("/api/v1/tables", headers={"X-Request-ID": "abc"})
    assert response.headers["X-Request-ID"] == "abc"
