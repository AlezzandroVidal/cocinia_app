from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from app.core.errors import DomainError

MAX_PERIOD_DAYS = 366


@dataclass(frozen=True)
class Period:
    """Días locales del restaurante, ambos incluidos."""

    start: date
    end: date

    @classmethod
    def last_days(cls, days: int, today: date) -> "Period":
        return cls(today - timedelta(days=days - 1), today)

    @property
    def days(self) -> int:
        return (self.end - self.start).days + 1

    def dates(self) -> list[date]:
        return [self.start + timedelta(days=i) for i in range(self.days)]

    def bounds(self, timezone: str) -> tuple[str, str]:
        """Instantes UTC [desde, hasta) para filtrar columnas timestamptz."""
        zone = ZoneInfo(timezone)
        since = datetime.combine(self.start, time.min, zone)
        until = datetime.combine(self.end + timedelta(days=1), time.min, zone)
        return since.astimezone(UTC).isoformat(), until.astimezone(UTC).isoformat()


def period_params(start: date | None = None, end: date | None = None) -> Period | None:
    if start is None and end is None:
        return None
    period = Period(start or end, end or start)  # type: ignore[arg-type]
    if period.end < period.start:
        raise DomainError("invalid_period", "La fecha final es anterior a la inicial", 422)
    if period.days > MAX_PERIOD_DAYS:
        raise DomainError("invalid_period", "El periodo máximo es de un año", 422)
    return period
