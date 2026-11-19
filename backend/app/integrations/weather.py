from dataclasses import dataclass
from datetime import datetime

import httpx

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
RAIN_THRESHOLD = 40
TIMEOUT_SECONDS = 8

_SUMMARY = [
    (0, "despejado"),
    (3, "parcialmente nublado"),
    (48, "con niebla"),
    (67, "con lluvia"),
    (77, "con nieve"),
    (82, "con chubascos"),
    (99, "con tormenta"),
]


@dataclass(frozen=True)
class Forecast:
    rain_probability: int
    temperature: float
    summary: str

    @property
    def suggested_area(self) -> str:
        return "indoor" if self.rain_probability >= RAIN_THRESHOLD else "terrace"


def describe(code: int) -> str:
    return next(text for limit, text in _SUMMARY if code <= limit)


def pick_hour(payload: dict, when: datetime) -> Forecast | None:
    hourly = payload.get("hourly", {})
    target = when.strftime("%Y-%m-%dT%H:00")
    if target not in hourly.get("time", []):
        return None
    i = hourly["time"].index(target)
    return Forecast(
        rain_probability=int(hourly["precipitation_probability"][i] or 0),
        temperature=float(hourly["temperature_2m"][i]),
        summary=describe(int(hourly["weather_code"][i])),
    )


async def forecast_at(
    latitude: float,
    longitude: float,
    timezone: str,
    when: datetime,
    client: httpx.AsyncClient | None = None,
) -> Forecast | None:
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "hourly": "precipitation_probability,temperature_2m,weather_code",
        "timezone": timezone,
        "start_date": when.date().isoformat(),
        "end_date": when.date().isoformat(),
    }
    owned = client is None
    client = client or httpx.AsyncClient(timeout=TIMEOUT_SECONDS)
    try:
        response = await client.get(FORECAST_URL, params=params)
        response.raise_for_status()
        return pick_hour(response.json(), when)
    # Sin pronóstico (fuera de rango o servicio caído) la reserva sigue: solo no se sugiere zona
    except httpx.HTTPError:
        return None
    finally:
        if owned:
            await client.aclose()
