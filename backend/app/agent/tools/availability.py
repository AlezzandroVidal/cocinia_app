"""Tool de disponibilidad: horarios libres de un día para un grupo, antes de reservar."""

from datetime import date
from typing import Any

from pydantic import BaseModel, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.agent.tools.reservations import BOOKING
from app.core.config import get_settings
from app.db.client import run_db
from app.modules.reservations import service

NEARBY = 3


class AvailabilityArgs(BaseModel):
    date: date
    party_size: int = Field(ge=1, le=20)
    time: str | None = Field(
        default=None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$", description="Hora pedida HH:MM"
    )


def _minutes(hhmm: str) -> int:
    hours, minutes = hhmm.split(":")
    return int(hours) * 60 + int(minutes)


# visitor, customer, waiter, admin · horarios libres de un día · sin confirmación
async def check_availability(ctx: ToolContext, args: AvailabilityArgs) -> dict[str, Any]:
    minutes = get_settings().reservation_minutes
    slots = await run_db(
        lambda: service.availability(ctx.db, ctx.restaurant_id, args.date, args.party_size, minutes)
    )
    free = [s for s in slots if s["indoor"] or s["terrace"]]
    result: dict[str, Any] = {"date": args.date.isoformat(), "party_size": args.party_size}
    if not free:
        return {**result, "available": False, "note": "Ese día no hay mesas libres o está cerrado."}
    if args.time:
        exact = next((s for s in free if s["time"] == args.time), None)
        # Las horas libres más cercanas a la pedida, para ofrecer alternativas
        nearby = sorted(free, key=lambda s: abs(_minutes(s["time"]) - _minutes(args.time)))
        result["requested"] = {"time": args.time, "available": exact is not None,
                               "areas": _areas(exact) if exact else []}  # fmt: skip
        result["alternatives"] = [s["time"] for s in nearby if s is not exact][:NEARBY]
    result["free_times"] = [s["time"] for s in free]
    return {**result, "available": True}


def _areas(slot: dict[str, Any]) -> list[str]:
    return [area for area in ("indoor", "terrace") if slot[area]]


TOOLS = [
    Tool(
        name="check_availability",
        description=(
            "Horarios con mesa libre de un día para un número de personas. Con time dice si "
            "esa hora está libre y ofrece las más cercanas. Úsala ANTES de create_reservation."
        ),
        params=AvailabilityArgs,
        handler=check_availability,
        roles=BOOKING,
        label="Buscando mesas libres…",
    ),
]
