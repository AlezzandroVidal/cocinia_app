from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.core.deps import Actor, get_actor
from app.db.client import get_db
from app.integrations.weather import Forecast
from app.main import create_app
from app.modules.reservations import router as reservations_router
from app.modules.reservations.tokens import issue_cancel_token
from tests.fakes.data import RESTAURANT, demo_db

HOURS = {d: [["00:00", "23:59"]] for d in ("mon", "tue", "wed", "thu", "fri", "sat", "sun")}
WAITER = Actor("waiter", RESTAURANT, user_id="u-waiter")


def setup(monkeypatch):
    db = demo_db()
    db.rows("restaurants")[0]["opening_hours"] = HOURS
    db.table("dining_tables").insert(
        {"restaurant_id": RESTAURANT, "number": 8, "seats": 6, "area": "indoor"}
    ).execute()
    sent = []
    monkeypatch.setattr(reservations_router, "send_confirmation", lambda *a: sent.append(a))
    app = create_app()
    app.dependency_overrides[get_actor] = lambda: WAITER
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app), db, sent


def tomorrow_at(hour: int) -> str:
    return (datetime.now() + timedelta(days=1)).replace(hour=hour, minute=0).isoformat()


def test_booking_with_email_sends_confirmation_and_can_be_cancelled(monkeypatch):
    api, db, sent = setup(monkeypatch)
    body = {
        "guest_name": "Lucía",
        "email": "lucia@example.com",
        "party_size": 4,
        "starts_at": tomorrow_at(20),
    }
    created = api.post("/api/v1/reservations", json=body)
    assert created.status_code == 201 and created.json()["table_number"] is not None
    assert len(sent) == 1

    seated = api.patch(
        f"/api/v1/reservations/{created.json()['id']}/status", json={"status": "seated"}
    )
    assert seated.json()["status"] == "seated"

    expires = datetime.now(UTC) + timedelta(days=2)
    token = issue_cancel_token(created.json()["id"], RESTAURANT, expires, get_settings())
    cancelled = api.post("/api/v1/public/reservations/cancel", json={"token": token})
    assert cancelled.json()["status"] == "cancelled"


def test_booking_without_email_sends_nothing(monkeypatch):
    api, _, sent = setup(monkeypatch)
    body = {"guest_name": "Pedro", "party_size": 2, "starts_at": tomorrow_at(13)}
    assert api.post("/api/v1/reservations", json=body).status_code == 201
    assert sent == []


def test_weather_reports_forecast_or_unavailable(monkeypatch):
    api, db, _ = setup(monkeypatch)

    async def forecast(*_):
        return Forecast(rain_probability=70, temperature=18.5, summary="Lluvia ligera")

    monkeypatch.setattr(reservations_router, "forecast_at", forecast)
    data = api.get("/api/v1/weather", params={"at": tomorrow_at(20)}).json()
    assert data == {
        "available": True,
        "rain_probability": 70,
        "temperature": 18.5,
        "summary": "Lluvia ligera",
        "suggested_area": "indoor",
    }

    db.rows("restaurants")[0]["latitude"] = None
    assert api.get("/api/v1/weather", params={"at": tomorrow_at(20)}).json()["available"] is False
