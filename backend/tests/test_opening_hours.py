from datetime import datetime

import pytest

from app.modules.restaurants.hours import is_open

DEMO = {"mon": [], "tue": [["12:00", "23:00"]], "fri": [["18:00", "02:00"]]}


def at(day: str, hhmm: str) -> datetime:
    # 2026-11-16 es lunes
    offset = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].index(day)
    hour, minute = map(int, hhmm.split(":"))
    return datetime(2026, 11, 16 + offset, hour, minute)


@pytest.mark.parametrize(
    ("day", "time", "expected"),
    [
        ("tue", "12:00", True),
        ("tue", "22:59", True),
        ("tue", "23:00", False),
        ("tue", "11:59", False),
        ("mon", "13:00", False),
        ("wed", "13:00", False),
        ("fri", "23:30", True),
        ("sat", "01:30", True),
        ("sat", "02:00", False),
    ],
)
def test_ranges_including_after_midnight(day, time, expected):
    assert is_open(DEMO, at(day, time)) is expected


def test_without_hours_is_always_open():
    assert is_open({}, at("mon", "04:00")) is True
