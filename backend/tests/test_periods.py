from datetime import date

import pytest
from fastapi.testclient import TestClient

from app.core.deps import Actor, get_actor
from app.core.errors import DomainError
from app.core.periods import Period, period_params
from app.db.client import get_db
from app.main import create_app
from app.modules.orders import service as orders
from app.modules.reports.service import sales_report
from tests.fakes.data import CHICHA, LOMO, RESTAURANT, demo_db, demo_session

ADMIN = Actor("admin", RESTAURANT, user_id="u-admin")


def test_period_bounds_use_local_midnight_and_validate_order():
    period = Period(date(2026, 11, 1), date(2026, 11, 2))
    assert period.days == 2
    assert period.bounds("America/Lima") == (
        "2026-11-01T05:00:00+00:00",
        "2026-11-03T05:00:00+00:00",
    )
    assert period_params() is None
    assert period_params(start=date(2026, 11, 5)) == Period(date(2026, 11, 5), date(2026, 11, 5))
    with pytest.raises(DomainError):
        period_params(date(2026, 11, 5), date(2026, 11, 1))
    with pytest.raises(DomainError):
        period_params(date(2025, 1, 1), date(2026, 11, 1))


def sold_order(db, created_at: str):
    draft = orders.add_item(db, RESTAURANT, demo_session(), LOMO, 2, None)
    orders.add_item(db, RESTAURANT, demo_session(), CHICHA, 1, None)
    orders.confirm(db, RESTAURANT, draft["id"], None)
    db.rows("orders")[-1]["created_at"] = created_at


def test_sales_report_for_a_period_includes_sales_by_table():
    db = demo_db()
    sold_order(db, "2026-11-10T01:30:00+00:00")  # 9 nov en Lima
    report = sales_report(db, RESTAURANT, period=Period(date(2026, 11, 9), date(2026, 11, 9)))
    assert (report["days"], report["orders"], str(report["total"])) == (1, 1, "96.00")
    assert [(t["orders"], str(t["total"])) for t in report["by_table"]] == [(1, "96.00")]
    other = sales_report(db, RESTAURANT, period=Period(date(2026, 11, 10), date(2026, 11, 12)))
    assert other["orders"] == 0 and len(other["by_day"]) == 3


def test_history_and_reservations_accept_date_ranges():
    db = demo_db()
    sold_order(db, "2026-11-10T01:30:00+00:00")
    app = create_app()
    app.dependency_overrides[get_actor] = lambda: ADMIN
    app.dependency_overrides[get_db] = lambda: db
    api = TestClient(app)

    found = api.get("/api/v1/orders/history?start=2026-11-09&end=2026-11-09").json()
    rows = [(o["status"], o["source"], o["total"]) for o in found["items"]]
    assert (rows, found["total"]) == ([("pending", "menu", 96.0)], 1)
    other_table = "00000000-0000-0000-0000-00000000ffff"
    by_table = f"/api/v1/orders/history?start=2026-11-09&end=2026-11-09&table_id={other_table}"
    assert api.get(by_table).json() == {"items": [], "total": 0}
    empty = api.get("/api/v1/orders/history?start=2026-11-10&end=2026-11-11").json()
    assert empty == {"items": [], "total": 0}
    assert api.get("/api/v1/orders/history?start=2026-11-10&end=2026-11-01").status_code == 422

    assert api.get("/api/v1/reservations?start=2026-11-01&end=2026-11-30").status_code == 200
    assert api.get("/api/v1/reservations").status_code == 422
    assert api.get("/api/v1/reports/sales?start=2026-11-09&end=2026-11-09").json()["orders"] == 1
