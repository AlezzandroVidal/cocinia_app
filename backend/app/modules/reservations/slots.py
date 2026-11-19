from datetime import date, datetime, time, timedelta

from app.modules.restaurants.hours import DAY_KEYS

SLOT_MINUTES = 30


def day_ranges(hours: dict[str, list[list[str]]], day: date) -> list[tuple[datetime, datetime]]:
    ranges = []
    for start, end in hours.get(DAY_KEYS[day.weekday()], []):
        opens = datetime.combine(day, time.fromisoformat(start))
        closes = datetime.combine(day, time.fromisoformat(end))
        if closes <= opens:
            closes += timedelta(days=1)
        ranges.append((opens, closes))
    return ranges


def candidate_slots(hours: dict, day: date, minutes: int) -> list[datetime]:
    # Sin horario configurado se ofrece todo el día; un día sin rangos está cerrado
    if hours:
        ranges = day_ranges(hours, day)
    else:
        midnight = datetime.combine(day, time())
        ranges = [(midnight, midnight + timedelta(days=1))]
    step, duration = timedelta(minutes=SLOT_MINUTES), timedelta(minutes=minutes)
    slots = []
    for opens, closes in ranges:
        current = opens
        while current + duration <= closes:
            slots.append(current)
            current += step
    return slots


def fits_hours(hours: dict, start: datetime, minutes: int) -> bool:
    if not hours:
        return True
    end = start + timedelta(minutes=minutes)
    previous_day = start.date() - timedelta(days=1)
    ranges = day_ranges(hours, start.date()) + day_ranges(hours, previous_day)
    return any(opens <= start and end <= closes for opens, closes in ranges)
