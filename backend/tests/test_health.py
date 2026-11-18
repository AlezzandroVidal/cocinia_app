from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.db.client import get_db
from app.main import create_app


def make_client() -> TestClient:
    app = create_app()
    app.dependency_overrides[get_db] = lambda: MagicMock()
    return TestClient(app)


def test_health_ok():
    response = make_client().get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_chat_requires_auth():
    response = make_client().post("/api/v1/agent/chat", json={"message": "hola"})
    assert response.status_code == 401
    assert response.json()["code"] == "unauthorized"
