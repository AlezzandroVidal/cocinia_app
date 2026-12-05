"""Tool del admin: métricas con gráfico en el chat (barras, línea en el tiempo o indicadores)."""

from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Any, Literal
from zoneinfo import ZoneInfo

from pydantic import BaseModel

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.agent.tools.reports import PERIOD_DAYS
from app.agent.tools.shared import ADMIN
from app.db.client import run_db
from app.modules.reports.service import sales_report

Metric = Literal["kpis", "sales_by_day", "orders_by_hour", "top_dishes", "sales_by_table"]
TITLES = {
    "sales_by_day": "Ventas por día",
    "orders_by_hour": "Pedidos por hora",
    "top_dishes": "Platos más pedidos",
    "sales_by_table": "Ventas por mesa",
}


class MetricsArgs(BaseModel):
    metric: Metric = "kpis"
    period: Literal["today", "week", "month"] = "week"


def _change(now: Decimal | int, before: Decimal | int) -> float | None:
    """Variación porcentual frente al periodo anterior (None si antes no hubo nada)."""
    return round(float((now - before) / before * 100), 1) if before else None


def _points(metric: str, report: dict[str, Any]) -> list[dict[str, Any]]:
    """Serie del gráfico: una etiqueta y un valor por barra o punto."""
    if metric == "sales_by_day":
        return [{"label": d["date"].strftime("%d/%m"), "value": float(d["total"])}
                for d in report["by_day"]]  # fmt: skip
    if metric == "orders_by_hour":
        return [{"label": f"{h['hour']}:00", "value": h["orders"]} for h in report["by_hour"]]
    if metric == "top_dishes":
        return [{"label": i["name"], "value": i["quantity"]} for i in report["top_items"]]
    return [{"label": f"Mesa {t['table_number']}", "value": float(t["total"])}
            for t in report["by_table"]]  # fmt: skip


def _kpis(report: dict[str, Any], before: dict[str, Any]) -> list[dict[str, Any]]:
    """Indicadores del periodo con su variación frente al periodo anterior."""
    top = report["top_items"][0]["name"] if report["top_items"] else "—"
    return [
        {"label": "Ventas", "value": float(report["total"]), "unit": "money",
         "change": _change(report["total"], before["total"])},
        {"label": "Pedidos", "value": report["orders"], "unit": "count",
         "change": _change(report["orders"], before["orders"])},
        {"label": "Ticket promedio", "value": float(report["average_ticket"]), "unit": "money",
         "change": _change(report["average_ticket"], before["average_ticket"])},
        {"label": "Plato estrella", "value": top, "unit": "text", "change": None},
    ]  # fmt: skip


def _build(ctx: ToolContext, args: MetricsArgs) -> dict[str, Any]:
    days = PERIOD_DAYS[args.period]
    info = ctx.db.table("restaurants").select("timezone").eq("id", ctx.restaurant_id).execute()
    today: date = datetime.now(ZoneInfo(info.data[0]["timezone"])).date()
    report = sales_report(ctx.db, ctx.restaurant_id, days, today)
    if args.metric == "kpis":
        before = sales_report(ctx.db, ctx.restaurant_id, days, today - timedelta(days=days))
        chart = {"kind": "kpis", "title": "Indicadores", "kpis": _kpis(report, before)}
    else:
        kind = "line" if args.metric == "sales_by_day" else "bar"
        unit = "money" if args.metric in ("sales_by_day", "sales_by_table") else "count"
        chart = {"kind": kind, "title": TITLES[args.metric], "unit": unit,
                 "points": _points(args.metric, report)}  # fmt: skip
    chart["period"] = args.period
    # El LLM recibe los mismos números que dibuja el gráfico, para comentarlos sin inventar
    summary = {k: v for k, v in chart.items() if k != "kind"}
    return {**summary, "ui": {"type": "chart", "data": chart}}


# admin · métricas con gráfico en el chat · sin confirmación
async def metrics_chart(ctx: ToolContext, args: MetricsArgs) -> dict[str, Any]:
    return await run_db(lambda: _build(ctx, args))


TOOLS = [
    Tool(
        name="metrics_chart",
        description=(
            "Muestra en el chat un gráfico de métricas del restaurante. metric: kpis "
            "(indicadores con variación frente al periodo anterior), sales_by_day (línea en el "
            "tiempo), orders_by_hour, top_dishes o sales_by_table (barras). period: today, "
            "week o month."
        ),
        params=MetricsArgs,
        handler=metrics_chart,
        roles=ADMIN,
        label="Preparando el gráfico…",
    ),
]
