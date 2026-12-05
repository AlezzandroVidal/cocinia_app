from datetime import date, datetime

import httpx

from app.core.config import Settings
from app.integrations import email as email_module
from app.integrations.email import Email, send_email
from app.integrations.reservation_email import Booking, reservation_email
from app.integrations.weather import describe, forecast_at, pick_hour
from app.modules.reservations.slots import candidate_slots, fits_hours

HOURS = {"tue": [["12:00", "23:00"]], "fri": [["18:00", "02:00"]]}
TUESDAY, FRIDAY = date(2026, 11, 17), date(2026, 11, 20)


def test_slots_end_when_a_two_hour_meal_still_fits():
    slots = candidate_slots(HOURS, TUESDAY, 120)
    assert (slots[0].strftime("%H:%M"), slots[-1].strftime("%H:%M"), len(slots)) == (
        "12:00",
        "21:00",
        19,
    )
    assert candidate_slots(HOURS, date(2026, 11, 16), 120) == []


def test_ranges_after_midnight():
    assert candidate_slots(HOURS, FRIDAY, 120)[-1] == datetime(2026, 11, 21, 0, 0)
    assert fits_hours(HOURS, datetime(2026, 11, 20, 23, 30), 120)
    assert not fits_hours(HOURS, datetime(2026, 11, 17, 22, 0), 120)


PAYLOAD = {
    "hourly": {
        "time": ["2026-11-20T20:00", "2026-11-20T21:00"],
        "precipitation_probability": [70, 10],
        "temperature_2m": [18.5, 18.0],
        "weather_code": [61, 2],
    }
}


def test_rain_suggests_indoor_and_missing_hour_is_none():
    forecast = pick_hour(PAYLOAD, datetime(2026, 11, 20, 20, 30))
    assert (forecast.rain_probability, forecast.summary, forecast.suggested_area) == (
        70,
        "con lluvia",
        "indoor",
    )
    assert pick_hour(PAYLOAD, datetime(2026, 11, 20, 21, 0)).suggested_area == "terrace"
    assert pick_hour(PAYLOAD, datetime(2026, 12, 25, 20, 0)) is None
    assert describe(0) == "despejado"


async def test_weather_service_failure_never_breaks_a_booking():
    ok = httpx.AsyncClient(
        transport=httpx.MockTransport(lambda r: httpx.Response(200, json=PAYLOAD))
    )
    down = httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(503)))
    when = datetime(2026, 11, 20, 20, 0)
    assert (await forecast_at(-12.1, -77.0, "America/Lima", when, ok)).rain_probability == 70
    assert await forecast_at(-12.1, -77.0, "America/Lima", when, down) is None


async def test_email_is_logged_without_provider_and_sent_with_resend():
    booking = Booking(
        "ana@cocinia.pe", "<Ana>", "Demo", "viernes 20/11 a las 20:00", 4, "indoor",
        "http://x/c?t=1", "http://app",
    )  # fmt: skip
    message = reservation_email(booking)
    assert "&lt;Ana&gt;" in message.html and "Salón" in message.html
    assert "http://x/c?t=1" in message.html and "http://app/icon-192.png" in message.html
    assert await send_email(Settings(_env_file=None), message) is False
    sent = []
    resend = httpx.AsyncClient(
        transport=httpx.MockTransport(
            lambda r: sent.append(r) or httpx.Response(200, json={"id": "e1"})
        )
    )
    settings = Settings(_env_file=None, email_provider="resend", resend_api_key="re_test")
    assert await send_email(settings, Email("ana@cocinia.pe", "Hola", "<p>x</p>"), resend) is True
    assert (
        sent[0].url == email_module.RESEND_URL
        and sent[0].headers["authorization"] == "Bearer re_test"
    )
