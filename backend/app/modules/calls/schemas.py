from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel

CustomerCallKind = Literal["waiter", "bill"]
# "scan": alguien escaneó el QR de una mesa que ya estaba ocupada
CallKind = Literal["waiter", "bill", "scan"]


class CallIn(BaseModel):
    kind: CustomerCallKind = "waiter"


class CallOut(BaseModel):
    id: UUID
    table_id: UUID
    table_number: int | None = None
    session_id: UUID | None
    kind: CallKind
    created_at: datetime
    resolved_at: datetime | None
