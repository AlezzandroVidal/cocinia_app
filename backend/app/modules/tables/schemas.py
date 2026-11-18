from uuid import UUID

from pydantic import BaseModel, Field


class TableOut(BaseModel):
    id: UUID
    number: int
    seats: int
    qr_token: UUID
    is_active: bool


class TablesCreate(BaseModel):
    count: int = Field(ge=1, le=50)
    seats: int = Field(default=4, ge=1, le=20)


class TableUpdate(BaseModel):
    seats: int | None = Field(default=None, ge=1, le=20)
    is_active: bool | None = None
