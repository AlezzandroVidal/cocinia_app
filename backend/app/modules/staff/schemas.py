from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

StaffRole = Literal["admin", "waiter", "kitchen"]


class StaffOut(BaseModel):
    id: UUID
    email: str | None
    full_name: str
    role: StaffRole
    is_active: bool
    created_at: datetime


class StaffInvite(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=80)
    role: StaffRole


class StaffInvited(StaffOut):
    temporary_password: str


class StaffUpdate(BaseModel):
    role: StaffRole | None = None
    is_active: bool | None = None
