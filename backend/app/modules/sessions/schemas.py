from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.core.money import Money
from app.modules.calls.schemas import CallOut
from app.modules.orders.schemas import OrderOut


class SessionOut(BaseModel):
    id: UUID
    table_id: UUID
    opened_at: datetime
    closed_at: datetime | None


class SessionTimelineOut(SessionOut):
    table_number: int | None
    opened_by_staff: bool
    orders: list[OrderOut]
    calls: list[CallOut]


class QrExchangeIn(BaseModel):
    qr_token: UUID


class TableSessionOut(BaseModel):
    token: str
    expires_at: datetime
    table_number: int
    restaurant_name: str
    table_was_occupied: bool = False


class BillLine(BaseModel):
    name: str
    quantity: int
    unit_price: Money
    amount: Money


class BillOut(BaseModel):
    session_id: UUID
    table_id: UUID
    currency: str
    lines: list[BillLine]
    subtotal: Money
    service: Money
    total: Money
    taxable: Money
    tax: Money
