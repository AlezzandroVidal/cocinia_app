"""Tools de reservas: clima (API externa), reservar y listar reservas del día."""

from datetime import date, datetime, time, timedelta
from typing import Any, Literal

from pydantic import BaseModel, EmailStr, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.agent.tools.shared import FRONT
from app.core.config import get_settings
from app.core.periods import Period
from app.db.client import run_db
from app.integrations import weather
from app.modules.reservations import service
from app.modules.reservations.notify import human_date, send_confirmation
from app.modules.reservations.schemas import PHONE

BOOKING = frozenset({"visitor", "customer", "waiter", "admin"})


class WhenArgs(BaseModel):
    date: date
    # Texto HH:MM: el formato "time" de JSON Schema exige segundos y zona, y Groq lo valida
    time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$", description="Hora local HH:MM")

    @property
    def moment(self) -> datetime:
        return datetime.combine(self.date, time.fromisoformat(self.time))


async def _forecast(ctx: ToolContext, info: dict, moment: datetime) -> weather.Forecast | None:
    """Pronóstico en la ubicación del restaurante, o None si no tiene coordenadas."""
    if info["latitude"] is None:
        return None
    return await weather.forecast_at(info["latitude"], info["longitude"], info["timezone"], moment)


# visitor, customer, waiter, admin · pronóstico del clima · sin confirmación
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
    phone: str | None = Field(default=None, pattern=PHONE, description="Celular de contacto")
    notes: str | None = Field(default=None, max_length=300)


# visitor, customer, waiter, admin · reserva una mesa · el visitante la confirma en el chat antes
async def create_reservation(ctx: ToolContext, args: ReservationArgs) -> dict[str, Any]:
    settings = get_settings()
    info = await run_db(lambda: service.restaurant_info(ctx.db, ctx.restaurant_id))
    local = args.moment
    # ── 1. Clima (API externa) solo si la persona no eligió zona ──────
    forecast = await _forecast(ctx, info, local) if args.area == "any" else None
    # Si llueve se elige el salón sin preguntar; el agente lo explica al confirmar
    area = "indoor" if forecast and forecast.suggested_area == "indoor" else args.area
    # ── 2. Reservar una mesa libre en esa zona ────────────────────────
    data = {**args.model_dump(exclude={"date", "time"}), "starts_at": local, "area": area}
    created = await run_db(
        lambda: service.create_reservation(
            ctx.db, ctx.restaurant_id, data, settings.reservation_minutes
        )
    )
    # ── 3. Correo de confirmación (opcional) ──────────────────────────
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
    days: int = Field(default=1, ge=1, le=31, description="Días desde date (7 = la semana)")


def _booking(info: dict, row: dict) -> dict[str, Any]:
    """Una reserva para el LLM: cuándo, quién, contacto y lo que pidió."""
    start = service.localize(info, datetime.fromisoformat(str(row["starts_at"])))
    return {
        "date": start.date().isoformat(),
        "time": start.strftime("%H:%M"),
        "guest": row["guest_name"],
        "party_size": row["party_size"],
        "table": row["table_number"],
        "area": row["area"],
        "status": row["status"],
        "phone": row.get("phone"),
        "email": row.get("email"),
        "notes": row.get("notes"),
    }


# waiter, admin · reservas de un día o un rango, con contacto · sin confirmación
async def list_reservations(ctx: ToolContext, args: DayArgs) -> dict[str, Any]:
    period = Period(args.date, args.date + timedelta(days=args.days - 1))
    rows = await run_db(lambda: service.list_between(ctx.db, ctx.restaurant_id, period))
    info = await run_db(lambda: service.restaurant_info(ctx.db, ctx.restaurant_id))
    active = [r for r in rows if r["status"] != "cancelled"]
    return {
        "from": period.start.isoformat(),
        "to": period.end.isoformat(),
        "total": len(active),
        "guests": sum(r["party_size"] for r in active),
        "cancelled": len(rows) - len(active),
        "reservations": [_booking(info, r) for r in rows],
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
        "Reservas de un día o de varios (days=7 para la semana) con nombre, personas, mesa, "
        "estado, celular, correo y notas, más el total de reservas y comensales.",
        DayArgs,
        list_reservations,
        FRONT,
        "Revisando reservas…",
    ),
]
