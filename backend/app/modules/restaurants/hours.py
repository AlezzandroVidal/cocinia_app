from datetime import datetime

DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
MINUTES_PER_DAY = 24 * 60

Ranges = list[list[str]]


def _minutes(hhmm: str) -> int:
    hours, minutes = hhmm.split(":")
    return int(hours) * 60 + int(minutes)


def _covers(ranges: Ranges, minute: int, from_previous_day: bool) -> bool:
    for start, end in ranges:
        opens, closes = _minutes(start), _minutes(end)
        crosses_midnight = closes <= opens
        if from_previous_day:
            if crosses_midnight and minute < closes:
                return True
        elif opens <= minute < (closes if not crosses_midnight else MINUTES_PER_DAY):
            return True
    return False


def is_open(hours: dict[str, Ranges], now: datetime) -> bool:
    # Sin horario configurado no se bloquea a nadie
    if not hours:
        return True
    minute = now.hour * 60 + now.minute
    today = DAY_KEYS[now.weekday()]
    yesterday = DAY_KEYS[(now.weekday() - 1) % 7]
    return _covers(hours.get(today, []), minute, False) or _covers(
        hours.get(yesterday, []), minute, True
    )
