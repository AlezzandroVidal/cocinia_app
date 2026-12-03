import json
from collections import defaultdict
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from typing import Any
from zoneinfo import ZoneInfo

from supabase import Client

from app.agent.llm.client import build_providers
from app.core.config import get_settings
from app.core.money import to_money
from app.modules.insights import metrics
from app.modules.reports.service import SOLD, order_lines

Row = dict[str, Any]
BATCH = 100
MESSAGE_COLUMNS = (
    "id, conversation_id, role, content, created_at, provider, model, latency_ms, "
    "tokens_in, tokens_out, tool_name, prompt_version, rating, error, failover"
)


def window(db: Client, restaurant_id: str, days: int, today: date | None = None):
    info = db.table("restaurants").select("timezone").eq("id", restaurant_id).execute().data[0]
    zone = ZoneInfo(info["timezone"])
    today = today or datetime.now(zone).date()
    first = today - timedelta(days=days - 1)
    since = datetime.combine(first, datetime.min.time(), zone).astimezone(UTC).isoformat()
    return zone, [first + timedelta(days=i) for i in range(days)], since


def conversations_since(db: Client, restaurant_id: str, since: str) -> list[Row]:
    return (
        db.table("conversations")
        .select("id, actor, table_id, session_id, created_at")
        .eq("restaurant_id", restaurant_id)
        .gte("created_at", since)
        .order("created_at", desc=True)
        .execute()
        .data
    )


def messages_of(db: Client, conversation_ids: list[str]) -> list[Row]:
    # Por lotes: una lista larga de ids no cabe en la URL de PostgREST
    rows: list[Row] = []
    for start in range(0, len(conversation_ids), BATCH):
        chunk = conversation_ids[start : start + BATCH]
        query = db.table("messages").select(MESSAGE_COLUMNS).in_("conversation_id", chunk)
        rows += query.order("id").execute().data
    return rows


def tool_audit(row: Row) -> Row:
    try:
        return json.loads(row["content"])
    except (TypeError, ValueError):
        return {}


def _orders(db: Client, restaurant_id: str, since: str) -> list[Row]:
    return (
        db.table("orders")
        .select("id, session_id, source, created_at")
        .eq("restaurant_id", restaurant_id)
        .in_("status", SOLD)
        .gte("created_at", since)
        .execute()
        .data
    )


def _totals(db: Client, orders: list[Row]) -> dict[str, Decimal]:
    totals: dict[str, Decimal] = defaultdict(Decimal)
    for line in order_lines(db, [o["id"] for o in orders]):
        totals[line["order_id"]] += to_money(line["unit_price"]) * line["quantity"]
    return totals


def _last_error(answers: list[Row]) -> str | None:
    failed = [m["created_at"] for m in answers if m.get("error")]
    return max(failed) if failed else None


def summary(db: Client, restaurant_id: str, days: int, today: date | None = None) -> Row:
    zone, day_list, since = window(db, restaurant_id, days, today)
    convs = conversations_since(db, restaurant_id, since)
    messages = messages_of(db, [c["id"] for c in convs])
    answers = metrics.replies(messages)
    tools = [
        {"tool_name": m["tool_name"], "ok": tool_audit(m).get("ok", True)}
        for m in messages
        if m["role"] == "tool"
    ]
    orders = _orders(db, restaurant_id, since)
    actors: dict[str, int] = defaultdict(int)
    for c in convs:
        actors[c["actor"]] += 1
    latest = answers[-1] if answers else None

    def local_day(m: Row) -> date:
        return datetime.fromisoformat(str(m["created_at"])).astimezone(zone).date()

    return {
        "days": days,
        "conversations": len(convs),
        "by_actor": dict(actors),
        "conversion": metrics.conversion(convs, orders),
        "tickets": metrics.tickets(orders, _totals(db, orders)),
        "performance": metrics.performance(answers),
        "by_day": metrics.daily(answers, day_list, local_day),
        "providers": [
            {"provider": p or "—", **v}
            for p, v in metrics.by_key(
                [a for a in answers if a.get("provider")], lambda m: m["provider"]
            ).items()
        ],
        "prompt_versions": [
            {"version": v or "—", **perf}
            for v, perf in sorted(
                metrics.by_key(answers, lambda m: m.get("prompt_version")).items(),
                key=lambda kv: str(kv[0]),
            )
        ],
        "tools": metrics.tool_usage(tools),
        "health": {
            "configured_providers": [p.name for p in build_providers(get_settings())],
            "last_error_at": _last_error(answers),
            "last_reply_failed": bool(latest and latest.get("error")),
        },
    }
