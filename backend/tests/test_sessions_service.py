from decimal import Decimal

import pytest

from app.core.errors import DomainError
from app.modules.orders import service as orders
from app.modules.sessions import billing, service, timeline
from tests.fakes.data import (
    LOMO,
    QR,
    RESTAURANT,
    SESSION,
    TABLE,
    demo_db,
    demo_session,
)


def test_qr_on_occupied_table_joins_and_alerts_staff_once():
    db = demo_db()
    table, session, joined = service.session_for_qr(db, QR)
    service.session_for_qr(db, QR)
    assert (table["number"], session["id"], joined) == (4, SESSION, True)
    calls = db.rows("waiter_calls")
    assert [(c["kind"], c["session_id"]) for c in calls] == [("scan", SESSION)]


def test_qr_opens_session_when_table_is_free():
    db = demo_db()
    db.rows("table_sessions").clear()
    _, session, joined = service.session_for_qr(db, QR)
    assert session["table_id"] == TABLE and session["closed_at"] is None
    assert not joined and not db.rows("waiter_calls")


def test_first_guest_of_a_table_opened_by_staff_joins_without_alert():
    db = demo_db()
    db.rows("table_sessions")[0]["opened_by"] = "mozo-1"
    _, _, first = service.session_for_qr(db, QR)
    assert not first and not db.rows("waiter_calls")
    _, _, second = service.session_for_qr(db, QR)
    assert second
    assert [c["kind"] for c in db.rows("waiter_calls")] == ["scan"]


def test_unknown_qr_is_not_found():
    with pytest.raises(DomainError):
        service.session_for_qr(demo_db(), "qr-falso")


def test_cannot_open_table_twice():
    with pytest.raises(DomainError) as exc:
        service.open_session(demo_db(), RESTAURANT, TABLE, "u-1")
    assert exc.value.code == "session_already_open"


def test_cannot_close_with_active_orders():
    db = demo_db()
    draft = orders.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    orders.confirm(db, RESTAURANT, draft["id"], None)
    with pytest.raises(DomainError) as exc:
        service.close_session(db, RESTAURANT, SESSION)
    assert exc.value.code == "session_has_active_orders"


def test_close_cancels_draft_and_resolves_calls():
    db = demo_db()
    orders.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    db.table("waiter_calls").insert({"restaurant_id": RESTAURANT, "table_id": TABLE,
                                     "session_id": SESSION, "kind": "bill"}).execute()  # fmt: skip
    closed = service.close_session(db, RESTAURANT, SESSION)
    assert closed["closed_at"] is not None
    assert db.rows("orders")[0]["status"] == "cancelled"
    assert db.rows("waiter_calls")[0]["resolved_at"] is not None


def test_bill_breaks_down_igv_and_ignores_drafts():
    db = demo_db()
    draft = orders.add_item(db, RESTAURANT, demo_session(), LOMO, 2, None)
    assert billing.build_bill(db, RESTAURANT, SESSION)["total"] == Decimal(0)
    orders.confirm(db, RESTAURANT, draft["id"], None)
    bill = billing.build_bill(db, RESTAURANT, SESSION)
    assert bill["lines"][0]["quantity"] == 2
    assert (bill["total"], bill["taxable"], bill["tax"]) == (
        Decimal("84.00"),
        Decimal("71.19"),
        Decimal("12.81"),
    )


def test_timeline_traces_orders_and_calls_of_the_visit():
    db = demo_db()
    draft = orders.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    orders.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    orders.confirm(db, RESTAURANT, draft["id"], None)
    service.session_for_qr(db, QR)
    trace = timeline.session_timeline(db, RESTAURANT, SESSION)
    assert trace["table_number"] == 4
    assert [o["status"] for o in trace["orders"]] == ["pending"]
    assert [c["kind"] for c in trace["calls"]] == ["scan"]
