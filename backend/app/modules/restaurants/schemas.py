from datetime import datetime

from pydantic import BaseModel, Field


class PublicRestaurantOut(BaseModel):
    name: str
    slug: str
    currency: str
    opening_hours: dict[str, list[list[str]]]
    is_open: bool


class VisitIn(BaseModel):
    slug: str = Field(min_length=1, max_length=60)


class VisitOut(BaseModel):
    token: str
    expires_at: datetime
