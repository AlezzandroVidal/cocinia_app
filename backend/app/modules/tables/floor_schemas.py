from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.modules.tables.schemas import (
    PLAN_HEIGHT,
    PLAN_WIDTH,
    Position,
    Rotation,
    TableArea,
    TableOut,
    TableShape,
)

ElementKind = Literal[
    "wall", "bar", "door", "window", "plant", "kitchen", "cashier", "restroom", "stairs", "zone"
]
# Clave del piso en el cuerpo: su id si ya existe, o un texto temporal si es nuevo
FloorKey = Field(min_length=1, max_length=64)


class FloorLevelIn(BaseModel):
    key: str = FloorKey
    name: str = Field(min_length=1, max_length=40)
    level: int = Field(ge=-5, le=50)


class FloorLevelOut(BaseModel):
    id: UUID
    name: str
    level: int


Size = Field(ge=40, le=400)
ElementSize = Field(ge=10, le=PLAN_WIDTH)


class FloorTableIn(BaseModel):
    """Mesa del editor: sin `id` es una mesa nueva."""

    id: UUID | None = None
    floor: str = FloorKey
    number: int = Field(ge=1, le=999)
    seats: int = Field(ge=1, le=20)
    shape: TableShape
    area: TableArea = "indoor"
    pos_x: float = Position
    pos_y: float = Field(ge=0, le=PLAN_HEIGHT)
    width: float = Size
    height: float = Size
    rotation: int = Rotation


class FloorElementBase(BaseModel):
    kind: ElementKind
    label: str | None = Field(default=None, max_length=40)
    pos_x: float = Position
    pos_y: float = Field(ge=0, le=PLAN_HEIGHT)
    width: float = ElementSize
    height: float = ElementSize
    rotation: int = Rotation


class FloorElement(FloorElementBase):
    floor: str = FloorKey


class FloorElementOut(FloorElementBase):
    id: UUID
    floor_id: UUID


class FloorIn(BaseModel):
    floors: list[FloorLevelIn] = Field(min_length=1, max_length=20)
    tables: list[FloorTableIn] = Field(max_length=200)
    elements: list[FloorElement] = Field(default=[], max_length=200)


class FloorOut(BaseModel):
    floors: list[FloorLevelOut]
    tables: list[TableOut]
    elements: list[FloorElementOut]
