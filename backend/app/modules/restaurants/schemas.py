from pydantic import BaseModel


class PublicRestaurantOut(BaseModel):
    name: str
    slug: str
    currency: str
    opening_hours: dict[str, list[list[str]]]
    is_open: bool
