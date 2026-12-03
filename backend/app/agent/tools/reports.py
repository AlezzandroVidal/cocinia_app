"""Tool del admin con el reporte de ventas (consultas predefinidas, sin SQL libre)."""

from typing import Any, Literal

from pydantic import BaseModel

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.agent.tools.shared import ADMIN
from app.db.client import run_db
from app.modules.reports.service import sales_report as build_sales_report

PERIOD_DAYS = {"today": 1, "week": 7, "month": 30}


class PeriodArgs(BaseModel):
    period: Literal["today", "week", "month"] = "week"


# admin · reporte de ventas · sin confirmación
async def sales_report(ctx: ToolContext, args: PeriodArgs) -> dict[str, Any]:
    # Consultas predefinidas: el modelo nunca escribe SQL
    report = await run_db(
        lambda: build_sales_report(ctx.db, ctx.restaurant_id, PERIOD_DAYS[args.period])
    )
    return {
        "period": args.period,
        "total": str(report["total"]),
        "orders": report["orders"],
        "average_ticket": str(report["average_ticket"]),
        "top_items": [f"{i['name']} ({i['quantity']})" for i in report["top_items"]],
        "peak_hours": [
            h["hour"] for h in sorted(report["by_hour"], key=lambda h: -h["orders"])[:3]
        ],
    }


TOOLS = [
    Tool(
        "sales_report",
        "Reporte de ventas del día, la semana o el mes: total, pedidos, ticket promedio, "
        "platos más pedidos y horas pico.",
        PeriodArgs,
        sales_report,
        ADMIN,
        "Calculando ventas…",
    ),
]
