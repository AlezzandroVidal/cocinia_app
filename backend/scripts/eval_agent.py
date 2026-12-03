import argparse
import asyncio
import json
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path
from time import perf_counter
from typing import Any

from app.agent.core.prompts import PROMPT_VERSION
from app.agent.core.runner import run_agent
from app.agent.llm.client import LLMClient, LLMUnavailableError, build_providers
from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from app.agent.tools.registry import ToolRegistry
from app.core.config import get_settings
from app.db.client import get_db
from app.modules.sessions import service as sessions
from scripts import eval_traps

ROOT = Path(__file__).resolve().parents[2]
CASES = ROOT / "docs" / "evaluacion" / "casos.json"


@dataclass
class CaseResult:
    id: str
    passed: bool
    tools: list[str] = field(default_factory=list)
    latency_ms: int = 0
    problems: list[str] = field(default_factory=list)
    reply: str = ""


async def evaluate_case(
    llm: Any, registry: ToolRegistry, ctx: ToolContext, case: dict
) -> CaseResult:
    started = perf_counter()
    tools, reply, problems = [], "", []
    try:
        async for event in run_agent(llm, registry, ctx, [], case["mensaje"]):
            if event.type == "tool":
                tools.append(event.data["name"])
                if not event.data["ok"]:
                    problems.append(f"tool con error: {event.data['name']}")
            if event.type == "final":
                reply = event.data["text"]
    except LLMUnavailableError:
        problems.append("LLM no disponible")
    problems += [f"faltó {t}" for t in case["herramientas_esperadas"] if t not in tools]
    problems += [f"usó {t}" for t in case["herramientas_prohibidas"] if t in tools]
    required = case["debe_incluir_alguna"]
    if required and not any(text in reply for text in required):
        problems.append("respuesta sin la información esperada")
    problems += [f"dijo «{text}»" for text in case["no_debe_incluir"] if text in reply]
    latency = round((perf_counter() - started) * 1000)
    return CaseResult(case["id"], not problems, tools, latency, problems, reply)


async def evaluate_patiently(
    llm: Any, registry: ToolRegistry, ctx: ToolContext, case: dict, wait: float, attempts: int
) -> CaseResult:
    # Los planes gratuitos limitan tokens por minuto: se espera y se repite en vez de fallar
    for _ in range(attempts - 1):
        result = await evaluate_case(llm, registry, ctx, case)
        if "LLM no disponible" not in result.problems:
            return result
        await asyncio.sleep(wait)
    return await evaluate_case(llm, registry, ctx, case)


def report(results: list[CaseResult], provider: str) -> str:
    passed = sum(r.passed for r in results)
    lines = [
        f"# Evaluación del agente · {provider} · prompt {PROMPT_VERSION} · {date.today()}",
        "",
        f"Casos superados: **{passed}/{len(results)}**. Fuente: `docs/evaluacion/casos.json`.",
        "",
        "| Caso | Resultado | Tools | Latencia | Observaciones |",
        "|---|---|---|---|---|",
    ]
    for r in results:
        status = "✅" if r.passed else "❌"
        tools, problems = ", ".join(r.tools) or "—", "; ".join(r.problems) or "—"
        lines.append(f"| {r.id} | {status} | {tools} | {r.latency_ms} ms | {problems} |")
    return "\n".join(lines) + "\n"


def _context(db, llm, restaurant_id: str, table: dict, session: dict, role: str) -> ToolContext:
    if role == "customer":
        ids = {"table_id": table["id"], "session_id": session["id"]}
    else:
        profile = (
            db.table("profiles").select("id").eq("restaurant_id", restaurant_id).eq("role", role)
        )
        found = profile.limit(1).execute().data
        ids = {"user_id": found[0]["id"] if found else None}
    return ToolContext(db=db, restaurant_id=restaurant_id, role=role, llm=llm, **ids)


def _rows(db, table: str, columns: str, restaurant_id: str) -> list[dict]:
    return db.table(table).select(columns).eq("restaurant_id", restaurant_id).execute().data


def _snapshot(db, restaurant_id: str) -> tuple[int, dict[str, bool], set[str]]:
    tables = _rows(db, "dining_tables", "number", restaurant_id)
    items = _rows(db, "menu_items", "id, is_available", restaurant_id)
    bookings = _rows(db, "reservations", "id", restaurant_id)
    last_table = max((t["number"] for t in tables), default=0)
    availability = {i["id"]: i["is_available"] for i in items}
    return last_table, availability, {r["id"] for r in bookings}


def _restore(
    db, restaurant_id: str, last_table: int, availability: dict[str, bool], bookings: set[str]
) -> None:
    # La evaluación usa la BD real: se deshacen mesas, platos agotados y reservas creadas
    for row in _rows(db, "reservations", "id", restaurant_id):
        if row["id"] not in bookings:
            db.table("reservations").delete().eq("id", row["id"]).execute()
    created = db.table("dining_tables").delete().eq("restaurant_id", restaurant_id)
    created.gt("number", last_table).execute()
    for item_id, available in availability.items():
        db.table("menu_items").update({"is_available": available}).eq("id", item_id).execute()


async def run(
    provider: str, slug: str, table_number: int, wait: float = 30, label: str = ""
) -> Path:
    settings = get_settings()
    settings.llm_order = [provider]
    llm = LLMClient(build_providers(settings), settings)
    db = get_db()
    restaurant_id = db.table("restaurants").select("id").eq("slug", slug).execute().data[0]["id"]
    table = (
        db.table("dining_tables")
        .select("id")
        .eq("restaurant_id", restaurant_id)
        .eq("number", table_number)
        .execute()
        .data[0]
    )
    session = sessions.find_open_session(db, restaurant_id, table["id"]) or sessions.open_session(
        db, restaurant_id, table["id"], None
    )
    last_table, availability, bookings = _snapshot(db, restaurant_id)
    registry = build_registry()
    results = []
    try:
        for case in json.loads(CASES.read_text(encoding="utf-8")):
            ctx = _context(db, llm, restaurant_id, table, session, case.get("rol", "customer"))
            planted = await eval_traps.plant(db, llm, restaurant_id, case.get("trampa"))
            try:
                results.append(await evaluate_patiently(llm, registry, ctx, case, wait, 4))
            finally:
                eval_traps.clear(db, restaurant_id, planted)
    finally:
        sessions.close_session(db, restaurant_id, session["id"])
        _restore(db, restaurant_id, last_table, availability, bookings)
    name = f"{provider}-{label}" if label else provider
    out = ROOT / "docs" / "evaluacion" / f"{date.today().isoformat()}-{name}.md"
    out.write_text(report(results, f"{provider} ({llm.model})"), encoding="utf-8")
    return out


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Evalúa al agente con los casos de docs/evaluacion"
    )
    parser.add_argument(
        "--provider", required=True, choices=["groq", "gemini", "openrouter", "ollama"]
    )
    parser.add_argument("--restaurant", default="demo")
    parser.add_argument(
        "--table", type=int, default=6, help="Mesa libre que se usa y se cierra al final"
    )
    parser.add_argument(
        "--wait", type=float, default=30, help="Segundos de espera ante límite de cuota"
    )
    parser.add_argument("--label", default="", help="Sufijo del reporte, p. ej. base o ajustado")
    args = parser.parse_args()
    out = asyncio.run(run(args.provider, args.restaurant, args.table, args.wait, args.label))
    print(f"Reporte: {out}")


if __name__ == "__main__":
    main()
