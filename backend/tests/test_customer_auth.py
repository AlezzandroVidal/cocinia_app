from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.core.table_session import TableClaims, issue_table_token
from app.db.client import get_db
from app.main import create_app
from tests.fakes.data import QR, RESTAURANT, SESSION, TABLE, demo_db


def make_client(db) -> TestClient:
    app = create_app()
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def session_header() -> dict[str, str]:
    token, _ = issue_table_token(TableClaims(RESTAURANT, TABLE, SESSION), get_settings())
    return {"X-Table-Session": token}


def test_qr_exchange_returns_usable_session_token():
    db = demo_db()
    client = make_client(db)
    exchanged = client.post("/api/v1/public/session", json={"qr_token": QR})
    assert exchanged.status_code == 200
    body = exchanged.json()
    assert body["table_number"] == 4 and body["restaurant_name"] == "Demo"
    menu = client.get("/api/v1/public/menu", headers={"X-Table-Session": body["token"]})
    assert menu.status_code == 200


def test_closed_session_token_is_rejected():
    db = demo_db()
    db.rows("table_sessions")[0]["closed_at"] = "2026-11-18T23:00:00+00:00"
    response = make_client(db).get("/api/v1/public/menu", headers=session_header())
    assert response.status_code == 401


def test_garbage_token_is_rejected():
    response = make_client(demo_db()).get(
        "/api/v1/public/menu", headers={"X-Table-Session": "no-es-un-token"}
    )
    assert response.status_code == 401


def test_old_qr_header_no_longer_authenticates():
    response = make_client(demo_db()).get("/api/v1/public/menu", headers={"X-Table-Token": QR})
    assert response.status_code == 401
