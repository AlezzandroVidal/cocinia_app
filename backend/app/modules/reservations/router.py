from datetime import date, datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request
from supabase import Client

from app.core.config import get_settings
from app.core.deps import FRONT, STAFF, Actor, require_roles
from app.core.rate_limit import limiter, public_limit
from app.db.client import get_db, run_db
from app.integrations.weather import forecast_at
from app.modules.reservations import service
from app.modules.reservations.notify import send_confirmation
from app.modules.reservations.schemas import (
    AvailabilityOut,
    CancelIn,
    ReservationIn,
    ReservationOut,
    ReservationStatusIn,
    WeatherOut,
)
from app.modules.reservations.tokens import decode_cancel_token

router = APIRouter(tags=["reservations"])

Db = Annotated[Client, Depends(get_db)]
Staff = Annotated[Actor, Depends(require_roles(*STAFF))]
Front = Annotated[Actor, Depends(require_roles(*FRONT))]
Booking = Annotated[Actor, Depends(require_roles("customer", "waiter", "admin"))]


@router.get("/reservations")
async def list_reservations(actor: Staff, db: Db, day: date) -> list[ReservationOut]:
    return await run_db(lambda: service.list_for_day(db, actor.restaurant_id, day))


@router.get("/reservations/availability")
async def availability(
    actor: Booking, db: Db, day: date, party_size: Annotated[int, Query(ge=1, le=20)]
) -> AvailabilityOut:
    minutes = get_settings().reservation_minutes
    slots = await run_db(
        lambda: service.availability(db, actor.restaurant_id, day, party_size, minutes)
    )
    return AvailabilityOut(date=day, party_size=party_size, slots=slots)


@router.post("/reservations", status_code=201)
async def create_reservation(
    body: ReservationIn, actor: Booking, db: Db, tasks: BackgroundTasks
) -> ReservationOut:
    settings = get_settings()
    data = body.model_dump()
    created = await run_db(
        lambda: service.create_reservation(
            db, actor.restaurant_id, data, settings.reservation_minutes
        )
    )
    if created.get("email"):
        info = await run_db(lambda: service.restaurant_info(db, actor.restaurant_id))
        local = service.localize(info, datetime.fromisoformat(str(created["starts_at"])))
        tasks.add_task(
            send_confirmation, settings, created, actor.restaurant_id, info["name"], local
        )
    return created


@router.patch("/reservations/{reservation_id}/status")
async def change_status(
    reservation_id: UUID, body: ReservationStatusIn, actor: Front, db: Db
) -> ReservationOut:
    rid = actor.restaurant_id
    return await run_db(lambda: service.change_status(db, rid, str(reservation_id), body.status))


@router.post("/public/reservations/cancel")
@limiter.limit(public_limit)
async def cancel_by_link(request: Request, body: CancelIn, db: Db) -> ReservationOut:
    reservation_id, restaurant_id = decode_cancel_token(body.token, get_settings())
    return await run_db(
        lambda: service.change_status(db, restaurant_id, reservation_id, "cancelled")
    )


@router.get("/weather")
async def weather(actor: Booking, db: Db, at: datetime) -> WeatherOut:
    info = await run_db(lambda: service.restaurant_info(db, actor.restaurant_id))
    if info["latitude"] is None or info["longitude"] is None:
        return WeatherOut(available=False)
    forecast = await forecast_at(
        info["latitude"], info["longitude"], info["timezone"], service.localize(info, at)
    )
    if forecast is None:
        return WeatherOut(available=False)
    return WeatherOut(
        available=True,
        rain_probability=forecast.rain_probability,
        temperature=forecast.temperature,
        summary=forecast.summary,
        suggested_area=forecast.suggested_area,
    )
