from typing import Literal, get_args
from uuid import UUID

from pydantic import BaseModel, Field

from app.core.money import Money

# Vocabulario cerrado de docs/04-agente.md: el filtro por alergias debe ser exacto
Allergen = Literal[
    "gluten", "crustaceos", "huevo", "pescado", "mani", "soya", "lacteos",
    "frutos_secos", "apio", "mostaza", "sesamo", "sulfitos", "moluscos", "altramuces",
]  # fmt: skip

ALLERGENS: tuple[str, ...] = get_args(Allergen)


class CategoryIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    sort_order: int = 0


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=60)
    sort_order: int | None = None


class CategoryOut(BaseModel):
    id: UUID
    name: str
    sort_order: int


class ItemIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    category_id: UUID | None = None
    description: str = Field(default="", max_length=500)
    ingredients: list[str] = Field(default_factory=list, max_length=40)
    allergens: list[Allergen] = Field(default_factory=list)
    price: Money = Field(ge=0, max_digits=10, decimal_places=2)
    image_url: str | None = None
    is_available: bool = True
    prep_minutes: int | None = Field(default=None, ge=1, le=180)


class ItemUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    category_id: UUID | None = None
    description: str | None = Field(default=None, max_length=500)
    ingredients: list[str] | None = Field(default=None, max_length=40)
    allergens: list[Allergen] | None = None
    price: Money | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    image_url: str | None = None
    is_available: bool | None = None
    prep_minutes: int | None = Field(default=None, ge=1, le=180)


class ItemOut(BaseModel):
    id: UUID
    category_id: UUID | None
    name: str
    description: str
    ingredients: list[str]
    allergens: list[str]
    price: Money
    image_url: str | None
    is_available: bool
    prep_minutes: int | None = None


class AvailabilityIn(BaseModel):
    available: bool


class PublicCategory(BaseModel):
    id: UUID | None
    name: str
    items: list[ItemOut]
