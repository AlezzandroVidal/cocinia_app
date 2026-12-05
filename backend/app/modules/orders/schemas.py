from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.core.money import Money
from app.modules.orders.status import OrderStatus


class DraftItemIn(BaseModel):
    menu_item_id: UUID
    quantity: int = Field(default=1, ge=1, le=20)
    notes: str | None = Field(default=None, max_length=200)
    table_id: UUID | None = None


class DraftNotesIn(BaseModel):
    notes: str | None = Field(default=None, max_length=300)
    table_id: UUID | None = None


class ConfirmIn(BaseModel):
    source: Literal["menu", "agent"] = "menu"


class StatusIn(BaseModel):
    status: OrderStatus


class OrderLineOut(BaseModel):
    id: UUID
    menu_item_id: UUID
    name: str
    quantity: int
    unit_price: Money
    notes: str | None
    image_url: str | None = None


class OrderOut(BaseModel):
    id: UUID
    table_id: UUID
    table_number: int | None
    session_id: UUID | None
    status: OrderStatus
    source: Literal["menu", "agent", "staff"] | None = None
    notes: str | None
    created_at: datetime
    # Hora del último cambio de estado: cuánto lleva listo un pedido
    updated_at: datetime | None = None
    items: list[OrderLineOut]
    total: Money


class OrderHistoryOut(BaseModel):
    items: list[OrderOut]
    total: int
