from datetime import date
from decimal import Decimal

from app.modules.insights.metrics import (
    conversion,
    daily,
    percentile,
    performance,
    tickets,
    tool_usage,
)


def test_percentile_uses_nearest_rank():
    values = [100, 200, 300, 400, 1000]
    assert (percentile(values, 50), percentile(values, 95)) == (300, 1000)
    assert percentile([], 50) is None


def test_performance_counts_errors_failovers_tokens_and_ratings():
    answers = [
        {"latency_ms": 800, "tokens_in": 10, "tokens_out": 4, "rating": 1},
        {"latency_ms": 1200, "tokens_in": 20, "tokens_out": 6, "failover": True, "rating": -1},
        {"latency_ms": None, "error": "llm_unavailable"},
    ]
    result = performance(answers)
    assert (result["replies"], result["p50_ms"], result["p95_ms"]) == (3, 800, 1200)
    assert (result["errors"], result["failovers"]) == (1, 1)
    assert (result["tokens_in"], result["tokens_out"]) == (30, 10)
    assert (result["thumbs_up"], result["thumbs_down"]) == (1, 1)


def test_daily_fills_days_without_replies():
    days = [date(2026, 11, 18), date(2026, 11, 19)]
    rows = daily([{"latency_ms": 500, "day": days[1]}], days, lambda m: m["day"])
    assert [r["replies"] for r in rows] == [0, 1]


def test_conversion_counts_customer_sessions_with_a_bot_order():
    convs = [
        {"actor": "customer", "session_id": "s1"},
        {"actor": "customer", "session_id": "s2"},
        {"actor": "waiter", "session_id": None},
    ]
    orders = [{"session_id": "s1", "source": "agent"}, {"session_id": "s2", "source": "menu"}]
    assert conversion(convs, orders) == {
        "chat_sessions": 2,
        "sessions_with_bot_order": 1,
        "rate": 50.0,
    }
    assert conversion([], [])["rate"] == 0.0


def test_tickets_compare_bot_and_manual_orders():
    orders = [
        {"id": "a", "source": "agent"},
        {"id": "b", "source": "menu"},
        {"id": "c", "source": "menu"},
    ]
    totals = {"a": Decimal("60"), "b": Decimal("20"), "c": Decimal("30")}
    by_source = {t["source"]: t for t in tickets(orders, totals)}
    assert by_source["agent"]["average_ticket"] == Decimal("60.00")
    assert (by_source["menu"]["orders"], by_source["menu"]["average_ticket"]) == (
        2,
        Decimal("25.00"),
    )


def test_tool_usage_ranks_tools_and_counts_failures():
    rows = [
        {"tool_name": "search_menu", "ok": True},
        {"tool_name": "search_menu", "ok": False},
        {"tool_name": "get_bill", "ok": True},
    ]
    assert tool_usage(rows)[0] == {"name": "search_menu", "calls": 2, "errors": 1}
