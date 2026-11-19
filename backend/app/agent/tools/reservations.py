from datetime import date, datetime, time
from typing import Any, Literal

from pydantic import BaseModel, EmailStr, Field

from app.agent.tools.base import Tool, ToolContext
from app.agent.tools.common import ADMIN, FRONT
from app.core.config import get_settings
from app.db.client import run_db
from app.integrations import weather
from app.modules.reports.service import sales_report as build_sales_report
from app.modules.reservations import service
from app.modules.reservations.notify import human_date, send_confirmation

BOOKING = frozenset({"customer", "waiter", "admin"})
PERIOD_DAYS = {"today": 1, "week": 7, "month": 30}


class WhenArgs(BaseModel):
    date: date
    # Texto HH:MM: el formato "time" de JSON Schema exige segundos y zona, y Groq lo valida
    time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$", description="Hora local HH:MM")

    @property
    def moment(self) -> datetime:
        return datetime.combine(self.date, time.fromisoformat(self.time))


async def _forecast(ctx: ToolContext, info: dict, moment: datetime) -> weather.Forecast | None:
    if info["latitude"] is None:
        return None
    return await weather.forecast_at(info["latitude"], info["longitude"], info["timezone"], moment)


async def check_weather(ctx: ToolContext, args: WhenArgs) -> dict[str, Any]:
    info = await run_db(lambda: service.restaurant_info(ctx.db, ctx.restaurant_id))
    forecast = await _forecast(ctx, info, args.moment)
    if forecast is None:
        return {"available": False, "note": "No hay pronóstico para esa fecha; no lo inventes."}
    return {
        "available": True,
        "rain_probability": forecast.rain_probability,
        "temperature": forecast.temperature,
        "summary": forecast.summary,
        "suggested_area": forecast.suggested_area,
    }


class ReservationArgs(WhenArgs):
    guest_name: str = Field(min_length=2, max_length=80)
    party_size: int = Field(ge=1, le=20)
    area: Literal["any", "indoor", "terrace"] = "any"
    email: EmailStr | None = None
    notes: str | None = Field(default=None, max_length=300)


async def create_reservation(ctx: ToolContext, args: ReservationArgs) -> dict[str, Any]:
    settings = get_settings()
    info = await run_db(lambda: service.restaurant_info(ctx.db, ctx.restaurant_id))
    local = args.moment
    forecast = await _forecast(ctx, info, local) if args.area == "any" else None
    # Si llueve se elige el salón sin preguntar; el agente lo explica al confirmar
    area = "indoor" if forecast and forecast.suggested_area == "indoor" else args.area
    data = {**args.model_dump(exclude={"date", "time"}), "starts_at": local, "area": area}
    created = await run_db(
        lambda: service.create_reservation(
            ctx.db, ctx.restaurant_id, data, settings.reservation_minutes
        )
    )
    start = service.localize(info, local)
    email_sent = bool(args.email) and await send_confirmation(
        settings, created, ctx.restaurant_id, info["name"], start
    )
    return {
        "ok": True,
        "when": human_date(start),
        "table": created["table_number"],
        "area": created["area"],
        "party_size": created["party_size"],
        "weather": forecast.summary if forecast else None,
        "rain_probability": forecast.rain_probability if forecast else None,
        "email_sent": email_sent,
    }


class DayArgs(BaseModel):
    date: date


async def list_reservations(ctx: ToolContext, args: DayArgs) -> dict[str, Any]:
    rows = await run_db(lambda: service.list_for_day(ctx.db, ctx.restaurant_id, args.date))
    info = await run_db(lambda: service.restaurant_info(ctx.db, ctx.restaurant_id))
    return {
        "reservations": [
            {
                "time": service.localize(
                    info, datetime.fromisoformat(str(r["starts_at"]))
                ).strftime("%H:%M"),
                "guest": r["guest_name"],
                "party_size": r["party_size"],
                "table": r["table_number"],
                "status": r["status"],
            }
            for r in rows
        ]
    }


class PeriodArgs(BaseModel):
    period: Literal["today", "week", "month"] = "week"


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
        "check_weather",
        "Pronóstico (lluvia y temperatura) de una fecha y hora en el restaurante.",
        WhenArgs,
        check_weather,
        BOOKING,
        "Consultando el clima…",
    ),
    Tool(
        "create_reservation",
        "Reserva una mesa. Con area 'any' elige salón si se pronostica lluvia. "
        "Pide antes nombre, personas, fecha y hora.",
        ReservationArgs,
        create_reservation,
        BOOKING,
        "Reservando la mesa…",
    ),
    Tool(
        "list_reservations",
        "Lista las reservas de un día.",
        DayArgs,
        list_reservations,
        FRONT,
        "Revisando reservas…",
    ),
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
