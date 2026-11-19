import math
from collections import Counter, defaultdict
from collections.abc import Callable, Iterable
from datetime import date
from decimal import Decimal
from typing import Any

from app.core.money import to_money

Row = dict[str, Any]


def percentile(values: list[int], pct: float) -> int | None:
    # Rango más cercano: siempre devuelve un valor observado
    if not values:
        return None
    ordered = sorted(values)
    return ordered[max(math.ceil(pct / 100 * len(ordered)) - 1, 0)]


def replies(messages: Iterable[Row]) -> list[Row]:
    return [m for m in messages if m["role"] == "assistant"]


def performance(answers: list[Row]) -> Row:
    latencies = [m["latency_ms"] for m in answers if m.get("latency_ms") is not None]
    return {
        "replies": len(answers),
        "p50_ms": percentile(latencies, 50),
        "p95_ms": percentile(latencies, 95),
        "errors": sum(1 for m in answers if m.get("error")),
        "failovers": sum(1 for m in answers if m.get("failover")),
        "tokens_in": sum(m.get("tokens_in") or 0 for m in answers),
        "tokens_out": sum(m.get("tokens_out") or 0 for m in answers),
        "thumbs_up": sum(1 for m in answers if m.get("rating") == 1),
        "thumbs_down": sum(1 for m in answers if m.get("rating") == -1),
    }


def by_key(answers: list[Row], key: Callable[[Row], Any]) -> dict[Any, Row]:
    groups: dict[Any, list[Row]] = defaultdict(list)
    for m in answers:
        groups[key(m)].append(m)
    return {k: performance(v) for k, v in groups.items()}


def daily(answers: list[Row], days: list[date], local_day: Callable[[Row], date]) -> list[Row]:
    grouped = by_key(answers, local_day)
    empty = performance([])
    return [{"date": d, **grouped.get(d, empty)} for d in days]


def tool_usage(tool_rows: list[Row]) -> list[Row]:
    calls: Counter[str] = Counter()
    failed: Counter[str] = Counter()
    for row in tool_rows:
        calls[row["tool_name"]] += 1
        failed[row["tool_name"]] += 0 if row.get("ok", True) else 1
    return [{"name": n, "calls": c, "errors": failed[n]} for n, c in calls.most_common()]


def conversion(conversations: list[Row], orders: list[Row]) -> Row:
    sessions = {c["session_id"] for c in conversations if c["actor"] == "customer"}
    sessions.discard(None)
    with_bot_order = {o["session_id"] for o in orders if o["source"] == "agent"} & sessions
    rate = round(len(with_bot_order) / len(sessions) * 100, 1) if sessions else 0.0
    return {
        "chat_sessions": len(sessions),
        "sessions_with_bot_order": len(with_bot_order),
        "rate": rate,
    }


def tickets(orders: list[Row], totals: dict[str, Decimal]) -> list[Row]:
    grouped: dict[str, list[Decimal]] = defaultdict(list)
    for order in orders:
        grouped[order["source"]].append(totals.get(order["id"], Decimal(0)))
    return [
        {
            "source": source,
            "orders": len(amounts),
            "total": sum(amounts, Decimal(0)),
            "average_ticket": to_money(sum(amounts, Decimal(0)) / len(amounts)),
        }
        for source, amounts in sorted(grouped.items())
    ]
