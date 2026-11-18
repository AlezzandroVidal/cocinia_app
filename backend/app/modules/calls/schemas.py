from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel

CallKind = Literal["waiter", "bill"]


class CallIn(BaseModel):
    kind: CallKind = "waiter"


class CallOut(BaseModel):
    id: UUID
    table_id: UUID
    table_number: int | None = None
    session_id: UUID | None
    kind: CallKind
    created_at: datetime
    resolved_at: datetime | None
