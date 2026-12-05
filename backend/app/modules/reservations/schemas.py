from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

Area = Literal["indoor", "terrace"]
ReservationStatus = Literal["pending", "confirmed", "cancelled", "seated"]
# Igual que el check de la columna: dígitos y espacios, con + opcional
PHONE = r"^\+?[0-9 ]{6,20}$"


class ReservationIn(BaseModel):
    guest_name: str = Field(min_length=2, max_length=80)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, pattern=PHONE)
    party_size: int = Field(ge=1, le=20)
    starts_at: datetime = Field(
        description="Sin zona horaria se interpreta en la hora del restaurante"
    )
    area: Area | Literal["any"] = "any"
    notes: str | None = Field(default=None, max_length=300)


class ReservationOut(BaseModel):
    id: UUID
    table_id: UUID | None
    table_number: int | None
    guest_name: str
    email: str | None
    phone: str | None = None
    party_size: int
    starts_at: datetime
    ends_at: datetime
    area: Area
    status: ReservationStatus
    notes: str | None


class ReservationStatusIn(BaseModel):
    status: Literal["confirmed", "cancelled", "seated"]


class Slot(BaseModel):
    time: str
    indoor: bool
    terrace: bool


class AvailabilityOut(BaseModel):
    date: date
    party_size: int
    slots: list[Slot]


class CancelIn(BaseModel):
    token: str = Field(min_length=10, max_length=2000)


class WeatherOut(BaseModel):
    available: bool
    rain_probability: int | None = None
    temperature: float | None = None
    summary: str | None = None
    suggested_area: Area | None = None
