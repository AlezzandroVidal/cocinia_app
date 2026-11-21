from datetime import UTC, datetime

import pytest

from app.core.errors import DomainError
from app.modules.orders import service as orders
from app.modules.restaurants import service as restaurants
from app.modules.sessions import service as sessions
from tests.fakes.data import LOMO, QR, RESTAURANT, SESSION, demo_db, demo_session

# Miércoles 2026-11-18 a las 08:00 en Lima (13:00 UTC)
MORNING = datetime(2026, 11, 18, 13, 0, tzinfo=UTC)
HOURS = {"wed": [["12:00", "23:00"]]}


def closed_db():
    db = demo_db()
    db.rows("restaurants")[0]["opening_hours"] = HOURS
    return db


def test_public_info_uses_restaurant_timezone():
    info = restaurants.get_public_info(closed_db(), RESTAURANT, MORNING)
    assert info["is_open"] is False
    later = datetime(2026, 11, 18, 20, 0, tzinfo=UTC)  # 15:00 en Lima
    assert restaurants.get_public_info(closed_db(), RESTAURANT, later)["is_open"] is True


def test_closed_restaurant_does_not_open_new_tables(monkeypatch):
    db = closed_db()
    db.rows("table_sessions").clear()
    monkeypatch.setattr(
        sessions, "ensure_open", lambda d, r: restaurants.ensure_open(d, r, MORNING)
    )
    with pytest.raises(DomainError) as exc:
        sessions.session_for_qr(db, QR)
    assert exc.value.code == "restaurant_closed"


def test_seated_diners_keep_their_session_after_closing(monkeypatch):
    monkeypatch.setattr(
        sessions, "ensure_open", lambda d, r: restaurants.ensure_open(d, r, MORNING)
    )
    _, session, _ = sessions.session_for_qr(closed_db(), QR)
    assert session["id"] == SESSION


def test_customer_sees_only_sent_orders_of_their_session():
    db = demo_db()
    draft = orders.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    assert orders.list_session_orders(db, SESSION) == []
    orders.confirm(db, RESTAURANT, draft["id"], SESSION)
    mine = orders.list_session_orders(db, SESSION)
    assert [o["status"] for o in mine] == ["pending"]
    assert orders.list_session_orders(db, "otra-sesion") == []
