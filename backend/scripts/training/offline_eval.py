"""Métricas de la primera decisión del agente en el split de prueba.

Sin dependencias: se sube junto al dataset y lo usa el script de Kaggle.
"""

import json
from collections import defaultdict
from typing import Any

Row = dict[str, Any]


def first_step(example: Row) -> tuple[list[Row], Row]:
    """Contexto hasta la primera respuesta del asistente y esa respuesta esperada."""
    messages = example["messages"]
    index = next(i for i, m in enumerate(messages) if m["role"] == "assistant")
    return messages[:index], messages[index]


def expected_call(message: Row) -> tuple[str, Row] | None:
    calls = message.get("tool_calls") or []
    if not calls:
        return None
    function = calls[0]["function"]
    return function["name"], json.loads(function["arguments"])


def parse_call(text: str) -> tuple[str, Row] | None:
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end <= start:
        return None
    try:
        data = json.loads(text[start : end + 1])
    except json.JSONDecodeError:
        return None
    if not isinstance(data, dict) or "name" not in data:
        return None
    arguments = data.get("parameters", data.get("arguments", {}))
    return str(data["name"]), arguments if isinstance(arguments, dict) else {}


def score(expected: Row, predicted_text: str) -> Row:
    wanted, got = expected_call(expected), parse_call(predicted_text)
    result = {
        "expects_tool": wanted is not None,
        "decision_ok": (wanted is None) == (got is None),
        "tool_ok": bool(wanted and got and wanted[0] == got[0]),
        "args_ok": bool(wanted and got and wanted == got),
    }
    return result


def _rate(rows: list[Row], key: str, only_tools: bool = False) -> float | None:
    pool = [r for r in rows if r["expects_tool"]] if only_tools else rows
    return round(sum(r[key] for r in pool) / len(pool), 3) if pool else None


def summarize(results: list[tuple[str, Row]]) -> Row:
    by_scenario: dict[str, list[Row]] = defaultdict(list)
    for scenario, row in results:
        by_scenario[scenario].append(row)
    rows = [row for _, row in results]

    def metrics(pool: list[Row]) -> Row:
        return {
            "n": len(pool),
            "decision": _rate(pool, "decision_ok"),
            "tool": _rate(pool, "tool_ok", only_tools=True),
            "args_exact": _rate(pool, "args_ok", only_tools=True),
        }

    return {
        "overall": metrics(rows),
        "by_scenario": {name: metrics(pool) for name, pool in sorted(by_scenario.items())},
    }
