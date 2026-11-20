from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

TableShape = Literal["square", "round"]
TableArea = Literal["indoor", "terrace"]
Rotation = Field(default=0, ge=0, le=359)

# Unidades del plano: lienzo lógico de 1000 × 700 que el frontend escala a la pantalla
PLAN_WIDTH, PLAN_HEIGHT = 1000, 700
Position = Field(ge=0, le=PLAN_WIDTH)


class TableOut(BaseModel):
    id: UUID
    number: int
    seats: int
    qr_token: UUID
    is_active: bool
    pos_x: float
    pos_y: float
    width: float
    height: float
    shape: TableShape
    area: TableArea = "indoor"
    rotation: int = 0
    floor_id: UUID | None = None


class TablesCreate(BaseModel):
    count: int = Field(ge=1, le=50)
    seats: int = Field(default=4, ge=1, le=20)


class TableUpdate(BaseModel):
    seats: int | None = Field(default=None, ge=1, le=20)
    is_active: bool | None = None
