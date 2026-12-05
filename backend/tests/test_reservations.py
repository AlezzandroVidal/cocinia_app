import json
from datetime import UTC, date, datetime, timedelta

import pytest

from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from app.core.config import get_settings
from app.core.errors import DomainError
from app.core.periods import Period
from app.integrations import weather
from app.modules.orders import service as orders
from app.modules.reports.service import sales_report
from app.modules.reservations import service
from app.modules.reservations.tokens import decode_cancel_token, issue_cancel_token
from tests.fakes.data import CHICHA, LOMO, RESTAURANT, SESSION, TABLE, demo_db, demo_session

NOW = datetime(2026, 11, 18, 17, 0, tzinfo=UTC)
FRIDAY_8PM = datetime(2026, 11, 20, 20, 0)
HOURS = {d: [["12:00", "23:00"]] for d in ("tue", "wed", "thu", "fri", "sat", "sun")}


def booking_db():
    db = demo_db()
    db.rows("restaurants")[0]["opening_hours"] = HOURS
    db.table("dining_tables").insert(
        [
            {"restaurant_id": RESTAURANT, "number": 5, "seats": 2, "area": "indoor"},
            {"restaurant_id": RESTAURANT, "number": 6, "seats": 6, "area": "terrace"},
        ]
    ).execute()
    return db


def book(db, **overrides):
    data = {
        "guest_name": "Ana",
        "party_size": 2,
        "starts_at": FRIDAY_8PM,
        "area": "any",
        **overrides,
    }
    return service.create_reservation(db, RESTAURANT, data, 120, NOW)


def test_smallest_free_table_is_assigned_and_overlaps_move_to_the_next():
    db = booking_db()
    assert book(db)["table_number"] == 5
    assert book(db)["table_number"] == 4
    assert book(db, area="terrace")["table_number"] == 6
    with pytest.raises(DomainError) as exc:
        book(db, starts_at=FRIDAY_8PM + timedelta(minutes=60))
    assert exc.value.code == "no_availability"
    assert book(db, starts_at=FRIDAY_8PM - timedelta(hours=2))["table_number"] == 5


def test_closed_hours_and_past_times_are_rejected():
    db = booking_db()
    with pytest.raises(DomainError) as closed:
        book(db, starts_at=datetime(2026, 11, 23, 20, 0))
    assert closed.value.code == "outside_hours"
    with pytest.raises(DomainError) as past:
        book(db, starts_at=datetime(2026, 11, 17, 20, 0))
    assert past.value.code == "past_time"


def test_day_listing_and_cancel_link():
    db = booking_db()
    created = book(db, email="ana@cocinia.pe")
    day = date(2026, 11, 20)
    [listed] = service.list_between(db, RESTAURANT, Period(day, day))
    assert listed["table_number"] == 5 and listed["status"] == "confirmed"
    expires = datetime.now(UTC) + timedelta(days=1)
    token = issue_cancel_token(created["id"], RESTAURANT, expires, get_settings())
    assert decode_cancel_token(token, get_settings()) == (created["id"], RESTAURANT)
    assert (
        service.change_status(db, RESTAURANT, created["id"], "cancelled")["status"] == "cancelled"
    )
    with pytest.raises(DomainError):
        decode_cancel_token("no-es-un-enlace", get_settings())


async def test_agent_books_indoor_when_rain_is_forecast(monkeypatch):
    rainy = weather.Forecast(rain_probability=80, temperature=17.0, summary="con lluvia")

    async def fake_forecast(*_):
        return rainy

    monkeypatch.setattr(weather, "forecast_at", fake_forecast)
    db = booking_db()
    ctx = ToolContext(
        db=db, restaurant_id=RESTAURANT, role="customer", table_id=TABLE, session_id=SESSION
    )
    args = {
        "guest_name": "Ana",
        "party_size": 4,
        "date": "2099-01-02",
        "time": "20:00",
        "email": "ana@cocinia.pe",
    }
    db.rows("restaurants")[0]["opening_hours"] = {}
    result = await build_registry().run(ctx, "create_reservation", json.dumps(args))
    assert result["area"] == "indoor" and result["weather"] == "con lluvia"
    assert result["email_sent"] is False
    weather_now = await build_registry().run(
        ctx, "check_weather", '{"date": "2099-01-02", "time": "20:00"}'
    )
    assert weather_now["suggested_area"] == "indoor"


def test_sales_report_groups_by_day_item_and_hour():
    db = demo_db()
    draft = orders.add_item(db, RESTAURANT, demo_session(), LOMO, 2, None)
    orders.add_item(db, RESTAURANT, demo_session(), CHICHA, 1, None)
    orders.confirm(db, RESTAURANT, draft["id"], None)
    db.rows("orders")[0]["created_at"] = "2026-11-18T01:30:00+00:00"
    report = sales_report(db, RESTAURANT, 7, date(2026, 11, 18))
    assert (str(report["total"]), report["orders"], str(report["average_ticket"])) == (
        "96.00",
        1,
        "96.00",
    )
    assert report["top_items"][0] == {"name": "Lomo saltado", "quantity": 2, "total": 84}
    assert len(report["by_day"]) == 7 and report["by_day"][-2]["orders"] == 1
    assert report["by_hour"] == [{"hour": 20, "orders": 1}]


def test_tool_time_is_plain_hh_mm_for_strict_providers():
    from app.agent.tools.reservations import WhenArgs

    schema = WhenArgs.model_json_schema()["properties"]["time"]
    assert "format" not in schema and schema["pattern"]
    assert WhenArgs(date="2026-12-01", time="20:00").moment.hour == 20
    with pytest.raises(ValueError):
        WhenArgs(date="2026-12-01", time="8pm")


async def test_admin_lists_a_range_with_contact_and_totals():
    db = booking_db()
    book(db, phone="+51 999 111 222", notes="Cumpleaños")
    book(db, guest_name="Luis", party_size=4, starts_at=FRIDAY_8PM + timedelta(days=2))
    ctx = ToolContext(db=db, restaurant_id=RESTAURANT, role="admin", user_id="u-admin")
    args = json.dumps({"date": "2026-11-20", "days": 7})
    result = await build_registry().run(ctx, "list_reservations", args)
    assert result["total"] == 2 and result["guests"] == 6
    first = result["reservations"][0]
    assert (first["date"], first["time"], first["phone"], first["notes"]) == (
        "2026-11-20",
        "20:00",
        "+51 999 111 222",
        "Cumpleaños",
    )
